import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";

const source=readFileSync(process.env.PANCHANG_ECLIPSE_FIXTURE || new URL("../eclipse-panchang.js",import.meta.url),"utf8");
test("annual eclipse discovery uses IST first contact instead of candidate tithi year",async()=>{
  const window={};
  vm.runInNewContext(source,{window,Date,console,setTimeout,clearTimeout});
  const calls=[];
  const api={Observer:function(){},findTithiTransitions:(_start,end)=>[
    {index:29,endTime:"2030-12-31T16:00:00Z"},{index:14,endTime:"2030-12-31T20:00:00Z"},{index:29,endTime:end}],
    getGrahana:(index,date)=>{
      calls.push(date.toISOString());
      const firstContact=index===29?"2030-12-31T19:00:00Z":"2030-12-31T17:00:00Z";
      return {type:index===29?"solar":"lunar",contact:{firstContact,peak:firstContact}};
    }};
  const results=await window.__OHDEclipsePanchangTools.discoverEclipses(2031,{lat:29,lon:80},api);
  assert.deepEqual(Array.from(results,item=>item.grahan.type),["solar"]);
  assert.equal(calls.length,2,"ignore the clipped final tithi");
});

test("superseded eclipse GPS callbacks cannot overwrite a newly selected city",()=>{
  const window={},callbacks=[],selected=[],errors=[];
  const gps={addEventListener:(_event,listener)=>{gps.click=listener;}};
  const preset={value:"",addEventListener:(_event,listener)=>{preset.change=listener;}};
  const container={querySelector:selector=>({"#ohd-eclipse-gps-btn":gps,"#ohd-eclipse-city-select":preset})[selector]};
  const marker="  window.initEclipsePanchang = initEclipsePanchang;";
  assert.ok(source.includes(marker));
  vm.runInNewContext(source.replace(marker,`
    renderShell=()=>{};
    renderLoading=()=>{};
    setLocationLabel=(_container,city)=>selected.push(city);
    renderError=(_container,error)=>errors.push(error);
    window.testController=createController();
    ${marker}
  `),{window,Date,console,setTimeout,clearTimeout,selected,errors,
    navigator:{geolocation:{getCurrentPosition:(success,failure)=>callbacks.push({success,failure})}}});
  window.testController.attach(container);
  gps.click();
  const city=window.__OHDEclipsePanchangTools.getPresetCities()[0];
  preset.value=String(city.id);
  preset.change();
  callbacks[0].success({coords:{latitude:23,longitude:76}});
  callbacks[0].failure(new Error("superseded GPS"));
  assert.equal(selected.length,1);
  assert.equal(selected[0].lat,city.lat);
  assert.equal(errors.length,0);
  gps.click();gps.click();
  callbacks[1].failure(new Error("older GPS"));
  callbacks[2].success({coords:{latitude:24,longitude:75}});
  assert.equal(errors.length,0);
  assert.equal(selected.at(-1).lat,24);
});

function initializationFixture() {
  let remembered = "पुराना नगर, India", finishSearch;
  const searches = [], calculations = [], labels = [], preserveQueries = [];
  const preset = {value:"", addEventListener(_event, listener) { this.change=listener; }};
  const input = {addEventListener(event, listener) { this[event]=listener; }};
  const button = {addEventListener(){}};
  const container = {querySelector(selector) {
    return {"#ohd-eclipse-city-select":preset,"#ohd-eclipse-location-input":input,
      "#ohd-eclipse-location-search-btn":button}[selector] || null;
  }};
  const window = {
    __ohdPanchangam: {},
    localStorage: {getItem:()=>remembered,setItem:(_key,value)=>{remembered=value;}}
  };
  const marker = "  window.initEclipsePanchang = initEclipsePanchang;";
  vm.runInNewContext(source.replace(marker, `
    renderStyles=()=>{};
    renderShell=()=>{};
    renderLoading=()=>{};
    installQueryClear=()=>{};
    setLocationLabel=(_container,location,preserveQuery)=>{labels.push(location);preserveQueries.push(preserveQuery);};
    discoverEclipses=async (_year,location)=>{calculations.push(location);return [];};
    renderEclipses=()=>{};
    ${marker}
  `), {window, document:{getElementById:()=>container}, Date, console, setTimeout, clearTimeout,
    labels, preserveQueries, calculations, fetch:url=>{
      searches.push(url);
      return new Promise(resolve=>{finishSearch=()=>resolve({
        ok:true,json:async()=>[{lat:"28.633",lon:"77.218",address:{city:"पुराना नगर",state:"दिल्ली"}}]
      });});
    }});
  return {window,preset,input,searches,calculations,labels,preserveQueries,finish:()=>finishSearch(),clearPreference:()=>{remembered=null;}};
}

test("an initial city lookup cannot replace a preset selected while the page loads",async()=>{
  const h=initializationFixture();
  const initialized=h.window.initEclipsePanchang(2026);
  assert.equal(h.searches.length,1);
  const city=h.window.__OHDEclipsePanchangTools.getPresetCities()[0];
  h.preset.value=String(city.id);
  h.preset.change();
  h.finish();
  await initialized;
  assert.deepEqual(h.calculations.map(location=>location.city),[city.city]);
  assert.equal(h.labels.at(-1).city,city.city);
  h.clearPreference();
  assert.equal((await h.window.__OHDEclipsePanchangTools.getInitialLocation()).city,city.city,
    "discarded restore must not overwrite the active observer in page memory");
});

test("normal startup keeps the city shown in the controls in sync with the calculation",async()=>{
  const h=initializationFixture();
  const initialized=h.window.initEclipsePanchang(2026);
  h.finish();
  await initialized;
  assert.equal(h.calculations[0].city,"पुराना नगर");
  assert.equal(h.labels[0]?.city,h.calculations[0].city);
});


test("restoring the observer does not clear a city query typed during startup",async()=>{
  const h=initializationFixture();
  const initialized=h.window.initEclipsePanchang(2026);
  h.input.input();
  h.finish();
  await initialized;
  assert.deepEqual(h.preserveQueries,[true]);
  assert.equal(h.calculations[0].city,"पुराना नगर");
});

test("shared public city wins over the old eclipse preference and GPS leaves both intact",async()=>{
  const {restorePublicCityId,resolveShareablePublicCity} = await import("../panchang-public-city-preference.mjs");
  const cityKey="ohdPanchangCityId",legacyKey="ohdEclipsePanchangCity";
  const storage=new Map([[cityKey,"profile:dehradun"],[legacyKey,"preset:1259503"]]);
  const selected=[],runs=[];
  const city={value:"",addEventListener(_event,fn){this.change=fn;}};
  const gps={addEventListener(_event,fn){this.click=fn;}};
  const container={querySelector:key=>({"#ohd-eclipse-city-select":city,"#ohd-eclipse-gps-btn":gps})[key]};
  let locate,finishNamed;
  const window={__ohdPanchangam:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
  const preference={restorePublicCityId,resolveShareablePublicCity:location=>{
    if(location.city==="देहरादून"&&finishNamed===undefined)
      return new Promise(resolve=>{finishNamed=()=>resolve(resolveShareablePublicCity(location));});
    return resolveShareablePublicCity(location);
  }};
  const marker="  window.initEclipsePanchang = initEclipsePanchang;";
  vm.runInNewContext(source.replace(marker,`
    cityPreferenceModuleUrl="fixture";
    withSharedCityPreference=read=>read(preference);
    renderStyles=()=>{};
    renderShell=()=>{};
    renderLoading=()=>{};
    renderEclipses=()=>{};
    setLocationLabel=(_c,l)=>selected.push(l);
    discoverEclipses=async (_y,l)=>{runs.push(l);return [];};
    ${marker}
  `),{window,document:{getElementById:()=>container},Date,console,setTimeout,clearTimeout,preference,
    navigator:{geolocation:{getCurrentPosition:fn=>{locate=fn;}}},selected,runs});
  await window.initEclipsePanchang(2026);
  assert.equal(runs.at(-1).city,"देहरादून");
  city.value="1259503";
  await city.change();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(runs.at(-1).city,"पिथौरागढ़");
  assert.equal(storage.get(cityKey),"profile:pithoragarh-project-target");
  assert.equal(storage.get(legacyKey),"preset:1259503");
  city.value="1273313";
  city.change();
  assert.equal(typeof finishNamed,"function");
  gps.click();
  locate({coords:{latitude:23.12345,longitude:76.12345}});
  finishNamed();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(selected.at(-1).lat,23.12345);
  assert.equal(runs.at(-1).lat,23.12345);
  assert.equal(storage.get(cityKey),"profile:pithoragarh-project-target");
  assert.equal(storage.get(legacyKey),"preset:1259503");
  assert.ok([...storage.values()].every(value=>!value.includes("23.12345")));
  await window.initEclipsePanchang(2027);
  assert.equal(runs.at(-1).lat,23.12345,"reinitializing in the same document keeps GPS");
});
