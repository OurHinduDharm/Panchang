import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
const place=(name,lat="29",lon="80")=>({name,lat,lon,address:{city:name}});
const response=rows=>({ok:true,json:async()=>rows});

function harness(filename,fetch,getTerrainElevation=async()=>42,schedule=setTimeout){
  const source=readFileSync(new URL("../"+filename,import.meta.url),"utf8");
  const start=source.indexOf("  var locationSearchGeneration=0;");
  const end=source.indexOf("  async function getDatePanchang(",start);
  assert.ok(start>=0&&end>start);
  const input={value:""},status={},searchButton={};
  const suggestions={children:[],replaceChildren(){this.children=[]},appendChild(button){this.children.push(button)}};
  const document={createElement(){return {setAttribute(){},addEventListener(name,fn){this.click=fn}}}};
  let selectedLocationInSession=null;
  const loads=[];
  const getSelection=new Function("setTimeout","locationInput","locationStatus","yearSelect","isPartialPublishedYear","locationSearchBtn","locationSuggestions","document","fetch","getTerrainElevation","tzLookup","isValidTimeZone","panchangCache","observerCache","locationEclipseCache","syncLocationUI","loads","console",
    "var selectedLocationInSession=null;function loadMonth(){loads.push(selectedLocationInSession)}\n"+source.slice(start,end)+"\nreturn {searchLocation,parseSearchCoordinate,get selected(){return selectedLocationInSession}};")(
      schedule,input,status,{value:"2030"},()=>false,searchButton,suggestions,document,fetch,getTerrainElevation,()=>"Asia/Kolkata",()=>true,new Map(),new Map(),new Map(),()=>{},loads,{warn(){}});
  return {input,status,searchButton,suggestions,loads,...getSelection};
}

for(const filename of ["monthly-vrat-parv-widget.js"]){
  test(filename+" ignores an older search response that completes last",async()=>{
    const first=deferred(),second=deferred();let calls=0;
    const h=harness(filename,()=>++calls===1?first.promise:second.promise);
    h.input.value="Almora";const a=h.searchLocation();
    h.input.value="Delhi";const b=h.searchLocation();
    second.resolve(response([place("Delhi")]));await b;
    first.resolve(response([place("Almora")]));await a;
    assert.deepEqual(h.suggestions.children.map(x=>x.textContent),["Delhi"]);
    await h.suggestions.children[0].click();
    assert.deepEqual(h.loads.map(x=>x.city),["Delhi"]);
  });

  test(filename+" rejects missing and out-of-range coordinates, but accepts zero",async()=>{
    const h=harness(filename,async()=>response([place("Invalid",null,"80"),place("Outside","91","80"),place("Zero","0","0")]));
    h.input.value="city";await h.searchLocation();
    const [invalid,outside,zero]=h.suggestions.children;
    await invalid.click();await outside.click();
    assert.equal(h.loads.length,0);
    await zero.click();
    assert.deepEqual([h.loads[0].lat,h.loads[0].lon],[0,0]);
    assert.ok(Number.isNaN(h.parseSearchCoordinate("",90)));
    assert.ok(Number.isNaN(h.parseSearchCoordinate(false,90)));
  });
}

test("shared renderer uses the selected timezone without an external elevation request",async()=>{
  let requests=0;
  const h=harness("monthly-vrat-parv-widget.js",async()=>{requests++;return response([place("A"),place("B")]);},()=>{throw Error("must not request commercial elevation")});
  h.input.value="city";await h.searchLocation();
  await h.suggestions.children[1].click();
  assert.equal(requests,1);
  assert.deepEqual(h.loads.map(x=>[x.city,x.elevation,x.elevationStatus,x.timeZone]),[["B",0,"unknown","Asia/Kolkata"]]);
});

test("monthly city search waits for Hindi keyboard composition to finish", () => {
  const source = readFileSync(new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");
  const start = source.indexOf('  locationInput.addEventListener("keydown"');
  const end = source.indexOf("  ensureFooterMonthNav();", start);
  assert.ok(start >= 0 && end > start);
  let onKey, searches = 0, prevented = 0;
  const input = {addEventListener(type, handler) {
    assert.equal(type, "keydown");
    onKey = handler;
  }};
  new Function("locationInput", "searchLocation", source.slice(start, end))(input, () => searches++);
  const press = options => onKey({key: "Enter", preventDefault() { prevented++; }, ...options});

  press({isComposing: true});
  press({isComposing: false, keyCode: 229});
  press({key: "ArrowDown"});
  assert.deepEqual([searches, prevented], [0, 0]);

  press({isComposing: false, keyCode: 13});
  assert.deepEqual([searches, prevented], [1, 1]);
});

test("a rejected second choice cancels pending resolution of the first Indian city",async()=>{
  const first=place("Delhi");
  first.address.country_code="in";
  const h=harness("monthly-vrat-parv-widget.js",async()=>response([first,place("Invalid",null)]));
  h.input.value="city";
  await h.searchLocation();
  const [delhi,invalid]=h.suggestions.children;
  const pending=delhi.click();
  await invalid.click();
  await pending;
  assert.match(h.status.textContent,/निर्देशांक/);
  assert.equal(h.loads.length,0);
});

test("empty or malformed rows do not invite a choice from an empty list",async()=>{
  const h=harness("monthly-vrat-parv-widget.js",async()=>response([null,false,"",[]]));
  h.input.value="Delhi";
  await h.searchLocation();
  assert.equal(h.suggestions.children.length,0);
  assert.match(h.status.textContent,/स्थान नहीं मिला/);
});

test("identical city results collapse while distinct coordinates stay selectable",async()=>{
  const h=harness("monthly-vrat-parv-widget.js",async()=>response([
    place("Delhi"),place("Delhi","29.00","80.0"),place("Delhi","28","77")
  ]));
  h.input.value="Delhi";
  await h.searchLocation();
  assert.equal(h.suggestions.children.length,2);
  await h.suggestions.children[1].click();
  assert.equal(h.loads[0].lat,28);
});

test("a response arriving after the search timeout cannot offer stale places",async()=>{
  const pending=deferred();
  let timeout;
  const h=harness("monthly-vrat-parv-widget.js",()=>pending.promise,undefined,fn=>{timeout=fn;});
  h.input.value="Delhi";
  const task=h.searchLocation();
  timeout();
  pending.resolve(response([place("Delhi")]));
  await task;
  assert.equal(h.suggestions.children.length,0);
  assert.equal(h.searchButton.disabled,false);
  assert.match(h.status.textContent,/प्रयास/);
});

test("a removed result cannot start a second calendar load after selection",async()=>{
  const h=harness("monthly-vrat-parv-widget.js",async()=>response([place("Delhi"),place("Almora")]));
  h.input.value="city";
  await h.searchLocation();
  const [first,second]=h.suggestions.children;
  await first.click();
  await second.click();
  assert.deepEqual(h.loads.map(x=>x.city),["Delhi"]);
});
