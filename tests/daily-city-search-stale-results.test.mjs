import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(process.env.PANCHANG_APP_FIXTURE || new URL("../app.js",import.meta.url),"utf8");

test("editing city search clears stale options and cancels the old request", async () => {
  const start=source.indexOf("let citySearchAbortController = null;");
  const end=source.indexOf("/* =========================================================\n   SELECT CITY",start);
  assert.ok(start>=0&&end>start);
  const callbacks=new Map(),requests=[],buttons=[];
  const cityInput={value:"Delhi",addEventListener:(type, fn)=>callbacks.set(type,fn)};
  const suggestions={innerHTML:"",appendChild(div){this.innerHTML+=div.textContent;}};
  const sandbox={cityInput,suggestions,window:{},AbortController,setTimeout,clearTimeout,
    document:{createElement(tag){const element={tag};buttons.push(element);return element;}},
    fetch:(url,{signal})=>new Promise(resolve=>requests.push({resolve,signal})),
    alert:()=>assert.fail("valid city query unexpectedly rejected")};
  vm.runInNewContext(source.slice(start,end),sandbox);
  const response=city=>({ok:true,json:async()=>[{display_name:city}]});
  const rendered=sandbox.performCitySearch();
  requests[0].resolve(response("Delhi"));
  await rendered;
  assert.match(suggestions.innerHTML,/Delhi/);
  assert.deepEqual(buttons.map(b=>[b.tag,b.type]),[["button","button"]]);
  cityInput.value="Mumbai";
  callbacks.get("input")?.();
  assert.equal(suggestions.innerHTML,"","displayed results are stale after editing");
  const pending=sandbox.performCitySearch();
  assert.match(suggestions.innerHTML,/शहर खोजा/);
  cityInput.value="";
  callbacks.get("input")?.();
  assert.equal(suggestions.innerHTML,"","typing cleared stale loading status");
  assert.equal(requests[1].signal.aborted,true);
  requests[1].resolve(response("Mumbai"));
  await pending;
  assert.equal(suggestions.innerHTML,"","late response did not restore stale options");
});

test("an edit cancels the queued search before it can fetch or alert", async () => {
  const start=source.indexOf("let citySearchAbortController = null;");
  const end=source.indexOf("/* =========================================================\n   SELECT CITY",start);
  const events=new Map(), timers=new Map(), requests=[], alerts=[];
  let id=0;
  const cityInput={value:"Delhi",addEventListener:(type,fn)=>events.set(type,fn)};
  const sandbox={cityInput,suggestions:{innerHTML:""},window:{},AbortController,
    setTimeout(fn){const next=++id;timers.set(next,fn);return next;},
    clearTimeout(timer){timers.delete(timer);},
    fetch(url){requests.push(new URL(url).searchParams.get("q"));return Promise.resolve({ok:true,json:async()=>[]});},
    alert(message){alerts.push(message);}
  };
  vm.runInNewContext(source.slice(start,end),sandbox);
  const flush=async()=>{for(const [key,fn] of timers){timers.delete(key);await fn();}};
  for(const next of ["Mumbai",""]){
    cityInput.value="Delhi";
    sandbox.window.searchCity();
    cityInput.value=next;
    events.get("input")();
    await flush();
  }
  assert.deepEqual(requests,[],"an unsubmitted replacement query was searched");
  assert.deepEqual(alerts,[],"a cancelled query must not show validation");
  cityInput.value="Mumbai";
  let prevented=0;
  const press=(key,isComposing=false)=>events.get("keydown")({key,isComposing,preventDefault(){prevented++;}});
  press("Tab");press("Enter",true);
  await flush();
  assert.equal(prevented,0);
  assert.deepEqual(requests,[]);
  press("Enter");
  assert.equal(prevented,1);
  sandbox.window.searchCity();
  await flush();
  assert.deepEqual(requests,["Mumbai"],"a new explicit search still runs once");
});
