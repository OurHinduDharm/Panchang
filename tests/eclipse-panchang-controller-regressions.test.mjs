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
