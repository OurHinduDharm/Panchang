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

 test("Daily navigation opens the canonical Blogger monthly page",()=>{
  const html=readFileSync(resolve("index.html"),"utf8");
  assert.match(html,/<a class="site-page-link" href="https:\/\/ourhindudharm\.blogspot\.com\/p\/masik-vrat-parv\.html">/);
  assert.doesNotMatch(html,/<a class="site-page-link" href="\.\/monthly-vrat-parv\.html">/);
});


test("monthly widget repairs Blogger-escaped clear glyph without duplicating its button",()=>{
  const source=readFileSync(resolve("monthly-vrat-parv-widget.js"),"utf8");
  const start=source.indexOf("  var locationClearBtn="),end=source.indexOf("  var locationSuggestions=",start);
  assert.ok(start>=0&&end>start);
  for(const existing of [true,false]){
    let button=existing?{textContent:"&#215;",style:{},setAttribute(k,v){this[k]=v}}:null;
    let added=0,events=0,focused=0;
    const parent={querySelector(){return button},appendChild(b){button=b;added++}};
    const input={parentElement:parent,value:"पिथौरागढ़",dispatchEvent(){events++},focus(){focused++}};
    const document={createElement(){return {style:{},setAttribute(k,v){this[k]=v},addEventListener(k,fn){this[k]=fn}}}};
    const run=new Function("locationInput","document","Event",source.slice(start,end)+"\nreturn {locationClearBtn,syncLocationClear};");
    const state=run(input,document,class Event{});
    assert.equal(state.locationClearBtn,button);
    assert.equal(button.textContent,String.fromCharCode(215));
    assert.equal(button["aria-label"],"स्थान खोज मिटाएँ");
    assert.equal(added,existing?0:1);
    state.syncLocationClear();assert.equal(button.hidden,false);
    if(!existing){button.click();assert.equal(events,1);assert.equal(focused,1);}
    input.value="";state.syncLocationClear();assert.equal(button.hidden,true);
  }
  const snippet=readFileSync(resolve("docs/monthly-vrat-parv-blogger-snippet.html"),"utf8");
  assert.ok(snippet.includes('clear.textContent="\\u00d7";'));
});


test("all eligible search inputs use the same entity-safe local clear control",()=>{
  const paths=["app.js","monthly-vrat-parv-widget.js","eclipse-panchang.js","annual-tara-city-page.mjs","janma-nakshatra.html"];
  const helpers=paths.map(path=>{
    const source=readFileSync(resolve(path),"utf8");
    const start=source.indexOf("function installQueryClear(input, label) {");
    assert.ok(start>=0,path);
    const end=source.indexOf("\n}\n",start)+2;
    assert.ok(end>start,path);
    return source.slice(start,end);
  });
  for(const fn of helpers)assert.equal(fn,helpers[0]);
  const styleNodes=[], children=[];
  const node=()=>({hidden:false,dataset:{},handlers:{},setAttribute(k,v){this[k]=v},addEventListener(k,fn){this.handlers[k]=fn},classList:{contains(){return false}},appendChild(child){child.parentElement=this;children.push(child)}});
  const doc={getElementById(){return styleNodes[0]},head:{appendChild(n){styleNodes.push(n)}},createElement(){return node()}};
  const parent=node();parent.insertBefore=(wrap)=>{wrap.parentElement=parent};
  const input=node();input.ownerDocument=doc;input.parentElement=parent;input.value="दिल्ली";
  let dispatched=0,focused=0;
  input.dispatchEvent=()=>{dispatched++;input.handlers.input()};
  input.focus=()=>{focused++};
  const install=new Function("Event",helpers[0]+"\nreturn installQueryClear;")(class Event{});
  const sync=install(input,"स्थान खोज मिटाएँ");
  const button=children.find(n=>n.className==="ohd-query-clear");
  assert.equal(button.textContent,String.fromCharCode(215));
  assert.equal(button.hidden,false);
  button.handlers.click();
  assert.equal(input.value,"");assert.equal(button.hidden,true);
  assert.equal(dispatched,1);assert.equal(focused,1);
  input.value="अल्मोड़ा";sync();assert.equal(button.hidden,false);
  assert.equal(styleNodes.length,1);
});
