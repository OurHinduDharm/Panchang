import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(process.env.PANCHANG_APP_FIXTURE || new URL("../app.js",import.meta.url),"utf8");

test("editing city search clears stale options and cancels the old request", async () => {
  const start=source.indexOf("let citySearchAbortController = null;");
  const end=source.indexOf("/* =========================================================\n   SELECT CITY",start);
  assert.ok(start>=0&&end>start);
  const callbacks=new Map(),requests=[];
  const cityInput={value:"Delhi",addEventListener:(type, fn)=>callbacks.set(type,fn)};
  const suggestions={innerHTML:"",appendChild(div){this.innerHTML+=div.textContent;}};
  const sandbox={cityInput,suggestions,window:{},AbortController,setTimeout,clearTimeout,
    document:{createElement:()=>({})},
    fetch:(url,{signal})=>new Promise(resolve=>requests.push({resolve,signal})),
    alert:()=>assert.fail("valid city query unexpectedly rejected")};
  vm.runInNewContext(source.slice(start,end),sandbox);
  const response=city=>({ok:true,json:async()=>[{display_name:city}]});
  const rendered=sandbox.performCitySearch();
  requests[0].resolve(response("Delhi"));
  await rendered;
  assert.match(suggestions.innerHTML,/Delhi/);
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
