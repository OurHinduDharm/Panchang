import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

import {normalizeSavedCityId} from "../annual-tara-pithoragarh-identity.mjs";
import {locations} from "../annual-tara-locations.mjs";

const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const start=app.indexOf("async function restorePublicCity()");
const end=app.indexOf("\ntry{",start);
assert.ok(start>=0&&end>start);
const key="ohdPanchangCityId";
const saved="geonames:1253405";
const place={id:1253405,name:"Varanasi",city:"Varanasi",admin1:"Uttar Pradesh",countryCode:"IN",
  latitude:25.31668,longitude:83.01041,elevation:81,elevationStatus:"estimated"};

function fixture(findTaraPlace, {event=false,shared=false}={}) {
  const memory=new Map([[key,saved]]);
  const localStorage={getItem:k=>memory.get(k),removeItem:k=>memory.delete(k)};
  const make=new Function("localStorage","cityPreferenceKey","annualCityProfiles","normalizeSavedCityId","findTaraPlace","hasEventLocation","hasSharedLocation",
    "let gpsRequest=0;\n"+app.slice(start,end)+"\nreturn {restorePublicCity,bump:()=>++gpsRequest};");
  return {memory,...make(localStorage,key,locations,normalizeSavedCityId,findTaraPlace,event,shared)};
}

test("a temporary catalogue failure does not erase the last saved city",async()=>{
  let attempts=0;
  const h=fixture(async id=>{
    assert.equal(id,"1253405");
    if(++attempts===1)throw new Error("Temporary network failure");
    return place;
  });
  assert.equal(await h.restorePublicCity(),undefined);
  assert.equal(h.memory.get(key),saved);
  const restored=await h.restorePublicCity();
  assert.equal(restored.city,"Varanasi");
  assert.equal(restored.cityId,place.id);
});

test("discard a city confirmed missing, but never erase a newer choice",async()=>{
  const h=fixture(async()=>null);
  await h.restorePublicCity();
  assert.equal(h.memory.has(key),false);
  let finish;
  const slow=fixture(()=>new Promise(resolve=>{finish=resolve;}));
  const restore=slow.restorePublicCity();
  slow.memory.set(key,"profile:delhi");
  finish(null);
  await restore;
  assert.equal(slow.memory.get(key),"profile:delhi");
});

test("links and newer in-page choices still take priority",async()=>{
  for(const options of [{event:true},{shared:true}]) {
    let calls=0;
    const h=fixture(async()=>{calls++;return place;},options);
    assert.equal(await h.restorePublicCity(),undefined);
    assert.equal(calls,0);
    assert.equal(h.memory.get(key),saved);
  }
  let finish;
  const h=fixture(()=>new Promise(resolve=>{finish=resolve;}));
  const restore=h.restorePublicCity();
  h.bump();
  finish(place);
  assert.equal(await restore,undefined);
});

test("daily restore uses the annual Pithoragarh observer for an existing catalogue preference", async () => {
  const h = fixture(async () => { throw new Error("unexpected catalogue lookup"); });
  h.memory.set(key, "geonames:1259503");
  const city = await h.restorePublicCity();
  assert.deepEqual([city.lat, city.lon, city.elevation, city.elevationStatus], [29.5828, 80.2182, 1650, "provided"]);
});
