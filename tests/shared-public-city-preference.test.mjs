import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {publicCityPreferenceKey,restorePublicCityId,resolveShareablePublicCity} from "../panchang-public-city-preference.mjs";

const load=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const daily=load("app.js"),monthly=load("monthly-vrat-parv-widget.js");
const cityIndex=JSON.parse(load("data/tara-india-places.json"));
const city=cityIndex.cities.find(row=>row[0]===1253405);
const place={id:city[0],city:city[1],name:city[1],latitude:city[4],longitude:city[5],elevation:city[6],
  countryCode:"IN",elevationStatus:"estimated"};

test("daily and monthly versions use the same public city key and support both existing forms",async()=>{
  assert.equal(daily.match(/const cityPreferenceKey = "([^"]+)"/)?.[1],publicCityPreferenceKey);
  assert.equal(monthly.match(/var publicCityPreferenceKey="([^"]+)"/)?.[1],publicCityPreferenceKey);
  const a=await restorePublicCityId("profile:delhi");
  const b=await restorePublicCityId("geonames:1253405",id=>{
    assert.equal(id,"1253405");return place;
  });
  assert.deepEqual([a.city,a.elevationStatus,a.timeZone],["नई दिल्ली","provided","Asia/Kolkata"]);
  assert.deepEqual([b.city,b.cityId,b.lat,b.lon,b.elevationStatus],[place.city,1253405,place.latitude,place.longitude,"estimated"]);
});

test("explicit Indian city selections use a canonical profile or a catalogue ID, not GPS or foreign coordinates",async()=>{
  const delhi=await resolveShareablePublicCity({city:"नई दिल्ली",countryCode:"in",lat:28.614,lon:77.209});
  assert.deepEqual([delhi.id,delhi.location.lat,delhi.location.elevation],["profile:delhi",28.6139,216]);
  const geo=await resolveShareablePublicCity({city:place.city,countryCode:"in"},async l=>({...l,cityId:1253405}));
  assert.equal(geo.id,"geonames:1253405");
  assert.equal(await resolveShareablePublicCity({countryCode:"in",observerSource:"gps"}),null);
  assert.equal(await resolveShareablePublicCity({countryCode:"jp"}),null);
  assert.equal(await resolveShareablePublicCity({countryCode:"in",city:"Local"},async l=>l),null);
  assert.equal(await restorePublicCityId('{"lat":29.3,"lon":80.2}'),null);
  assert.equal(await restorePublicCityId("profile:__proto__"),null);
  assert.equal(await restorePublicCityId("geonames:1253405",async()=>({...place,elevation:Infinity})),null);
});

test("a slow saved-city restore does not overwrite a newer selection or erase preferences",async()=>{
  const start=monthly.indexOf("  async function startWithSavedCity()");
  const end=monthly.indexOf("  void startWithSavedCity();",start);
  let release,loads=0,pref="profile:delhi";
  const input={value:"पिथौरागढ़"};
  const {startWithSavedCity,bump,get}=new Function("window","withPublicCityPreference","locationInput","loadMonth","syncLocationUI",
    'var publicCityPreferenceKey="ohdPanchangCityId",locationSelectionGeneration=0,locationSearchGeneration=0,selectedLocationInSession=null,requestToken=0;'+
    monthly.slice(start,end)+';return {startWithSavedCity,bump(){locationSelectionGeneration++;},get(){return selectedLocationInSession;}};')(
    {localStorage:{getItem:()=>pref}},()=>new Promise(r=>{release=r;}),input,()=>loads++,()=>{});
  const result=startWithSavedCity();
  bump();pref="profile:dehradun";
  release(await restorePublicCityId("profile:delhi"));
  await result;
  assert.equal(get(),null);
  assert.equal(input.value,"पिथौरागढ़");
  assert.equal(pref,"profile:dehradun");
  assert.equal(loads,1);
});

test("restoring the annual Pithoragarh catalogue ID matches the shared project profile", async () => {
  const fromProfile = await restorePublicCityId("profile:pithoragarh-project-target");
  const fromSearch = await restorePublicCityId("geonames:1259503");
  assert.deepEqual(fromSearch, fromProfile);
});

test("future festival search uses the verified city-centre index for Hindi and English aliases",async()=>{
  const {searchPublicFestivalCities}=await import("../panchang-public-city-preference.mjs");
  const {matchPlaces}=await import("../annual-tara-place-search.mjs");
  const lookup=q=>matchPlaces(cityIndex,q);
  for(const [query,id,height] of [["वाराणसी",1253405,86],["Varanasi",1253405,86],["मुंबई",1275339,8],["लखनऊ",1264733,126]]){
    const first=(await searchPublicFestivalCities(query,lookup))[0];
    assert.equal(first.id,"geonames:"+id);
    assert.equal(first.location.elevation,height);
    assert.equal(first.location.elevationStatus,"estimated");
    assert.equal(first.location.timeZone,"Asia/Kolkata");
  }
  const [pith]=await searchPublicFestivalCities("पिथौरागढ़",lookup);
  assert.equal(pith.id,"profile:pithoragarh-project-target");
  assert.equal(pith.location.elevation,1650);
  assert.deepEqual(await searchPublicFestivalCities("Invalid",()=>[{...place,elevation:Infinity}]),[]);
});

test("uppercase Indian country codes can share the selected city", async () => {
  const location = {countryCode: "IN", city: "नई दिल्ली", lat: 28.6139, lon: 77.2090};
  assert.equal((await resolveShareablePublicCity(location))?.id, "profile:delhi");
  assert.equal(await resolveShareablePublicCity({...location, observerSource: "gps"}), null);
});
