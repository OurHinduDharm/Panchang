import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import {permitPublicWidget} from "../public-host-guard.mjs";
import {publicReferenceUrl} from "../public-reference-links.mjs";
import { inPublicFestivalScope, publicDeviJayantiCards, separateAshtamiCards } from "../festival-public-scope.mjs";

const source = (await readFile(new URL("../festival-widget.js", import.meta.url), "utf8"))
  .replace(/^import \{publicReferenceUrl\}[^\n]+\n/m, "")
  .replace(/^import \{installBloggerContentAnchors\}[^\n]+\n/m, "")
  .replace(/^import \{permitPublicWidget\}[^\n]+\n/m, "")
  .replace(/^import \{inPublicFestivalScope,publicDeviJayantiCards,separateAshtamiCards\}[^\n]+\n/m, "")
  .replace(/const tithiVyaptiModulePromise = import\([^\n]+\n[^\n]+\n  \}\);/,
    "const tithiVyaptiModulePromise = Promise.resolve(null);")
  .replaceAll("import.meta.url", '"https://widget.test/festival-widget.js"');

function node() {
  return {
    children: [], listeners: {}, classList: {add(){}},
    get childNodes() { return this.children; },
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren() { this.children = []; this.textContent = ""; },
    setAttribute() {},
    addEventListener(event, handler) { this.listeners[event] = handler; }
  };
}

function fixture(fetchMonth, day = 25) {
  const mount = node();
  const calls = new Map(), listeners = {}, intervals = [], requestOptions=[], frames=[], scrolls=[];
  let focused = null;
  const win = {addEventListener(event,fn){listeners[event]=fn;}, requestAnimationFrame(fn){frames.push(fn);}, scrollY:1500, scrollTo(options){scrolls.push(options);}};
  let clock = new Date(2026,7,day,12);
  class AugustDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock.getTime()])); }
  }
  runInNewContext(source, {
    URL, Date: AugustDate, console, AbortController, setTimeout, clearTimeout,
    setInterval(fn){intervals.push(fn);}, window:win,
    publicReferenceUrl, permitPublicWidget, installBloggerContentAnchors(){}, inPublicFestivalScope, publicDeviJayantiCards, separateAshtamiCards,
    Node: {TEXT_NODE:3,ELEMENT_NODE:1},
    document: {baseURI:"https://ourhindudharm.blogspot.com/",visibilityState:"visible",addEventListener(event,fn){listeners[event]=fn;},getElementById: () => mount, createElement(tag) {
      const el=node();
      Object.defineProperty(el,"isConnected",{get:()=>Boolean(find(n=>n===el))});
      el.focus=options=>{focused={el,options};};
      el.getBoundingClientRect=()=>({top:-1000});
      // This fixture only exercises plain-text descriptions.
      if(tag==="template"){
        el.content={childNodes:[]};
        Object.defineProperty(el,"innerHTML",{set(value){el.content.childNodes=[{nodeType:3,nodeValue:String(value)}];}});
      }
      return el;
    }, createTextNode(value){return { ...node(),textContent:String(value)};}},
    async fetch(url, options) {
      requestOptions.push(options);
      const path = new URL(url).pathname;
      if (!path.startsWith("/data/festivals/")) return {ok: false, status: 404};
      const key = path.split("/").at(-1).replace(".json", "");
      const attempt = (calls.get(key) ?? 0) + 1;
      calls.set(key, attempt);
      return fetchMonth(key, attempt);
    }
  });
  function find(predicate, root = mount) {
    if (predicate(root)) return root;
    for (const c of root.children) {
      const match = find(predicate, c);
      if (match) return match;
    }
  }
  function count(predicate,root=mount){return Number(predicate(root))+root.children.reduce((sum,c)=>sum+count(predicate,c),0);}
  return {find, count, calls, requestOptions, scrolls, get focused(){return focused;}, flushFrames(){while(frames.length)frames.shift()();}, tick(){intervals.forEach(fn=>fn());},
    advance(ms){clock=new Date(clock.getTime()+ms);}, emit(event){listeners[event]?.();}, click(label) {
    const button = find(n => n.type === "button" && n.textContent.includes(label));
    assert.ok(button, "expected button: " + label);
    button.listeners.click();
  }};
}

const settle = () => new Promise(resolve => setImmediate(resolve));
const month = events => ({ok: true, json: async () => ({events})});
const approved = (date, title) => ({date, title, reviewStatus: "approved"});
const findClass = (h, name) => h.find(n => n.className === "ohd-fw-" + name);

test("a failed September request preserves August cards and retries the same page", async () => {
  const h = fixture((key, attempt) => {
    if (key === "2026-08") return month([approved("2026-08-28", "पहला पर्व")]);
    if (key === "2026-09") return attempt === 1 ? {ok: false, status: 503} :
      month([approved("2026-09-07", "दूसरा पर्व")]);
    return month([]);
  });
  await settle();
  assert.equal(findClass(h, "name")?.textContent, "पहला पर्व");
  assert.match(findClass(h, "load-error")?.textContent ?? "", /लोड नहीं/);
  h.click("अगले");
  assert.equal(findClass(h, "empty"), undefined);
  h.click("फिर");
  await settle();
  assert.equal(h.calls.get("2026-09"), 2);
  assert.equal(findClass(h, "name")?.textContent, "दूसरा पर्व");
  assert.equal(findClass(h, "load-error"), undefined);
});

test("an invalid response is not a verified empty period", async () => {
  const h = fixture(key => key === "2026-09"
    ? {ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); }} : month([]));
  await settle();
  assert.ok(findClass(h, "load-error"));
  assert.equal(findClass(h, "empty"), undefined);
});

test("an error in an optional lookup does not replace a successfully loaded empty period", async () => {
  const h = fixture(key => key === "2026-07"
    ? {ok: false, status: 404} : month([]));
  await settle();
  assert.ok(findClass(h, "empty"));
  assert.equal(findClass(h, "load-error"), undefined);
});

test("a failure affects only the 10-day page that needs the missing month", async () => {
  const h = fixture(key => key === "2026-09" ? {ok: false, status: 503} : month([]), 20);
  await settle();
  assert.ok(findClass(h, "empty"));
  assert.equal(findClass(h, "load-error"), undefined);
  h.click("अगले");
  assert.ok(findClass(h, "load-error"));
  assert.equal(findClass(h, "empty"), undefined);
  h.click("पिछले");
  assert.ok(findClass(h, "empty"));
});

 test("upcoming widget holds disputed Jayantis and displays one independent renamed card", async () => {
 const h=fixture(key=>key==="2026-08"?month([
   approved("2026-08-28","श्री बाला सिद्धविद्या जयंती"),
   approved("2026-08-28","अन्नपूर्णा सिद्धविद्या जयंती"),
   approved("2026-08-28","अन्नपूर्णा जयंती"),
   approved("2026-08-29","सामान्य पर्व")
 ]):month([]));
 await settle();
 assert.ok(h.find(n=>n.textContent==="श्री बाला त्रिपुरसुंदरी जयंती"));
 assert.equal(h.count(n=>n.className==="ohd-fw-name"&&n.textContent==="श्री अन्नपूर्णा जयंती"),1);
 assert.equal(h.find(n=>n.textContent==="श्री बाला सिद्धविद्या जयंती"),undefined);
 assert.equal(h.find(n=>n.textContent==="अन्नपूर्णा सिद्धविद्या जयंती"),undefined);
 assert.ok(h.find(n=>n.textContent==="सामान्य पर्व"));
 });

test("returning to a tab after midnight reloads today and drops expired events", async()=>{
 const h=fixture(key=>key==="2026-08"?month([approved("2026-08-25","पुराना पर्व"),approved("2026-08-26","नया पर्व")]):month([]));
 await settle();
 assert.equal(findClass(h,"name")?.textContent,"पुराना पर्व");
 h.advance(24*60*60*1000);
 h.emit("pageshow");h.emit("visibilitychange");
 await settle();
 assert.equal(h.calls.get("2026-08"),2);
 assert.equal(findClass(h,"name")?.textContent,"नया पर्व");
 assert.equal(findClass(h,"status")?.textContent,"आज");
 assert.ok(h.requestOptions.every(o=>o?.cache==="no-cache"&&o.signal));
});
test("visible tab refreshes only after the freshness interval",async()=>{
 const h=fixture((key,attempt)=>key==="2026-08"?month([approved("2026-08-28",attempt===1?"पहला संस्करण":"नया संस्करण")]):month([]));
 await settle();
 h.advance(14*60000);h.tick();await settle();
 assert.equal(h.calls.get("2026-08"),1);
 h.advance(60000);h.tick();await settle();
 assert.equal(h.calls.get("2026-08"),2);
 assert.equal(findClass(h,"name")?.textContent,"नया संस्करण");
});
test("failed visible month retries on reconnect without simultaneous loads",async()=>{
 const h=fixture((key,attempt)=>key==="2026-08"?(attempt===1?{ok:false,status:503}:month([approved("2026-08-28","फिर उपलब्ध")])):month([]));
 await settle();
 assert.ok(findClass(h,"load-error"));
 h.emit("online");h.emit("online");await settle();
 assert.equal(h.calls.get("2026-08"),2);
 assert.equal(findClass(h,"name")?.textContent,"फिर उपलब्ध");
 assert.equal(findClass(h,"load-error"),undefined);
});

test("pagination alone focuses the current heading and resets scroll after layout", async () => {
  const h=fixture(key=>key==="2026-08"?month([approved("2026-08-28","पहला पर्व")]):month([approved("2026-09-07","दूसरा पर्व")]));
  await settle();
  h.flushFrames();
  assert.equal(h.scrolls.length,0);
  assert.equal(h.focused,null);
  h.click("अगले");
  const nextTitle=findClass(h,"title");
  assert.equal(h.focused.el,nextTitle);
  assert.equal(h.focused.options.preventScroll,true);
  assert.equal(h.scrolls.length,0);
  h.flushFrames();
  assert.equal(h.scrolls.length,1);
  assert.equal(h.scrolls[0].top,400);
  assert.equal(h.scrolls[0].behavior,"instant");
  h.click("पिछले");
  assert.equal(h.focused.el,findClass(h,"title"));
  h.flushFrames();
  assert.equal(h.scrolls.length,2);
  h.click("अगले");
  h.click("पिछले");
  h.flushFrames();
  assert.equal(h.scrolls.length,3,"the replaced page must not scroll");
  h.advance(15*60000);h.tick();await settle();h.flushFrames();
  assert.equal(h.scrolls.length,3,"automatic refresh must not scroll");
});

test("malformed approved date ranges do not erase valid sibling cards; retry restores list", async () => {
 const h=fixture((key,attempt)=>key==="2026-08" ? month(attempt===1 ? [
   approved("2026-08-28","सही पर्व"),
   {...approved("2026-08-29","अमान्य अवधि"),endDate:"2026-99-99"},
   {...approved("2026-08-30","असंभव दिन"),endDate:"2026-09-31"},
   {...approved("2026-08-31","उलटी अवधि"),endDate:"2026-08-25"}
 ]:[approved("2026-08-28","सही पर्व"),{...approved("2026-08-29","सुधरा पर्व"),endDate:"2026-08-30"}]):month([]));
 await settle();
 assert.equal(findClass(h,"name")?.textContent,"सही पर्व");
 assert.equal(h.count(n=>n.className==="ohd-fw-name"),1);
 assert.ok(findClass(h,"load-error"));
 assert.equal(findClass(h,"empty"),undefined);
 h.click("फिर");await settle();
 assert.equal(h.count(n=>n.className==="ohd-fw-name"),2);
 assert.equal(findClass(h,"load-error"),undefined);
});
test("all malformed rows and mismatched month metadata are not verified empty periods", async()=>{
 const a=fixture(key=>key==="2026-08"?month([null,{...approved("2026-08-27","अमान्य"),endDate:"2026-08-20"}]):month([]));
 await settle();
 assert.ok(findClass(a,"load-error"));
 assert.equal(findClass(a,"empty"),undefined);
 const b=fixture(key=>key==="2026-08"?{ok:true,json:async()=>({year:2026,month:9,events:[approved("2026-08-28","गलत मास का डेटा")]})}:month([]));
 await settle();
 assert.ok(findClass(b,"load-error"));
 assert.equal(findClass(b,"name"),undefined);
 assert.equal(findClass(b,"empty"),undefined);
});
