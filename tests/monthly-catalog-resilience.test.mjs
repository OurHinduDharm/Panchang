import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {separateMonthlyNavratriCards,mergeMonthlyNavratriCards,mergeMonthlySaraswatiCards,uniqueMonthlyFestivalCards} from "../festival-public-scope.mjs";
import {approvedCalendarEvents} from "../festival-calendar-export.mjs";
import {isPartialFestivalYear,partialFestivalMonth} from "../festival-partial-year.mjs";
import {normalizeFestivalObserver,isCanonicalFestivalObserver,festivalObserverCacheKey} from "../festival-local-year-client.mjs";

const widget=readFileSync(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
const approved={date:"2026-11-01",title:"स्वीकृत पर्व",reviewStatus:"approved"};
const emptyNavratri=()=>Promise.resolve({events:[],recognized:false});
const emptyEclipse=()=>Promise.resolve({events:[],failed:false});
const result=data=>({ok:true,json:async()=>data});
const catalogue=(events,month=11)=>({year:2026,month,status:"approved",events});

function harness(source,overrides={}){
  const start=source.indexOf("  const partialAnnualCache=new Map();");
  const end=source.indexOf("  function ensureYearOption(",start);
  assert.ok(start>=0&&end>start);
  const draws=[],requests=[],focuses=[],exports=[];
  const yearSelect={value:"2026"},monthSelect={value:"11"},countEl={textContent:""};
  const config={
    fetch:async()=>result(catalogue([approved])),
    buildDynamicNavratriEvents:emptyNavratri,
    buildLocationEclipseEvents:emptyEclipse,
    buildSaraswatiNakshatraEvents:async()=>[],
    fetchDwadashiYear:async()=>null,
    mergeAnnualDwadashiEvents:data=>data,
    isPartialPublishedYear:()=>false,isPartialFestivalYear,partialFestivalMonth,
    normalizeFestivalObserver,isCanonicalFestivalObserver,festivalObserverCacheKey,
    getLocalLocation:()=>({name:"पिथौरागढ़",lat:29.5828,lon:80.2182,elevation:1650,timeZone:"Asia/Kolkata"}),
    loadLocalFestivalYear:async()=>{throw Error("unexpected worker calculation")},cancelLocalFestivalYear:()=>{},
    separateMonthlyNavratriCards,mergeMonthlyNavratriCards,mergeMonthlySaraswatiCards,uniqueMonthlyFestivalCards,
    ...overrides
  };
  const load=new Function("config","yearSelect","monthSelect","countEl","draws","requests","focuses","exports","approvedCalendarEvents",
    `let requestToken=0,activeMonthRequest=null,locationEclipseCalculationFailed=false,renderedCards;
    const searchInput={},listTitle={},months=Array(12).fill("माह"),eventsEl={replaceChildren(){},appendChild(){}};
    // The isolated loadMonth harness omits DOM setup; assert reset happens before syncing the clear button.
    function syncFestivalQueryClear(){if(searchInput.value!=="")throw Error("Festival search must reset before clear button sync");}
    const reviewMode=false;
    function updateCalendarExport(data,year,month){exports.push({year,month,events:approvedCalendarEvents(data,year,month)})}
    const document={createElement(){return {}}},console={warn(){}};
    const setTimeout=()=>1,clearTimeout=()=>{};
    const fetch=(url,opts)=>{requests.push({url,signal:opts?.signal});return config.fetch(url,opts)};
    const {buildDynamicNavratriEvents,buildLocationEclipseEvents,buildSaraswatiNakshatraEvents,fetchDwadashiYear,mergeAnnualDwadashiEvents,separateMonthlyNavratriCards,mergeMonthlyNavratriCards,mergeMonthlySaraswatiCards,uniqueMonthlyFestivalCards,isPartialPublishedYear,isPartialFestivalYear,partialFestivalMonth,normalizeFestivalObserver,isCanonicalFestivalObserver,festivalObserverCacheKey,loadLocalFestivalYear,cancelLocalFestivalYear,getLocalLocation}=config;
    function scheduleSpecialPunyaKaal(){} function syncMonthNavigationButtons(){} function isLegacyNavratriDailyEvent(){return false}
    function focusFestivalCard(){focuses.push(true)}
    function render(data,year,month){draws.push({year,month,events:data.events.slice()});countEl.textContent=data.events.length+" प्रविष्टियाँ"}
    `+source.slice(start,end)+"\nreturn loadMonth;"
  )(config,yearSelect,monthSelect,countEl,draws,requests,focuses,exports,approvedCalendarEvents);
  return {load,draws,requests,focuses,exports,yearSelect,monthSelect,countEl};
}

test("optional Navratri failure preserves reviewed month and other successful enrichments",async()=>{
  const eclipse={date:"2026-11-09",title:"ग्रहण",isLocationEclipse:true};
  const h=harness(widget,{
    buildDynamicNavratriEvents:async()=>{throw Error("temporary calculation failure")},
    buildLocationEclipseEvents:async()=>({events:[eclipse],failed:false})
  });
  await h.load();
  assert.deepEqual(h.draws.at(-1).events,[approved,eclipse]);
});

test("optional Saraswati failure does not erase an already displayed catalog",async()=>{
  const h=harness(widget,{buildSaraswatiNakshatraEvents:async()=>{throw Error("temporary failure")}});
  await h.load();
  assert.deepEqual(h.draws.at(-1).events,[approved]);
});

test("unexpected late enrichment failure never replaces reviewed list with empty fallback",async()=>{
  let fallbackCalls=0;
  const h=harness(widget,{
    buildDynamicNavratriEvents:()=>{fallbackCalls++;return emptyNavratri()},
    mergeAnnualDwadashiEvents:()=>{throw Error("temporary error")}
  });
  await h.load();
  assert.deepEqual(h.draws.map(d=>d.events),[[approved]]);
  assert.equal(fallbackCalls,1);
  assert.equal(h.focuses.length,1);
});

test("malformed monthly catalog uses the existing fallback without crashing",async()=>{
  const dynamic={date:"2026-11-02",title:"गतिशील पर्व"};
  const h=harness(widget,{fetch:async()=>result(null),buildDynamicNavratriEvents:async()=>({events:[dynamic],recognized:true})});
  await h.load();
  assert.deepEqual(h.draws.at(-1).events,[dynamic]);
});

for(const [name,source] of [["shared widget",widget]]){
  test(name+" cancels a superseded month request and renders only the latest month",async()=>{
    let calls=0;
    const h=harness(source,{fetch:(_url,opts)=>{
      if(++calls===1)return new Promise((_resolve,reject)=>opts.signal.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")),{once:true}));
      return Promise.resolve(result(catalogue([{...approved,date:"2026-12-01"}],12)));
    }});
    const first=h.load();
    h.monthSelect.value="12";
    const second=h.load();
    await Promise.all([first,second]);
    assert.equal(h.requests[0].signal.aborted,true);
    assert.equal(h.requests[1].signal.aborted,false);
    assert.ok(h.draws.length>0);
    assert.ok(h.draws.every(d=>d.month===12&&d.events.every(e=>e.date.startsWith("2026-12-"))));
    assert.equal(h.exports.filter(e=>e.month!==undefined).length,1);
    assert.equal(h.exports.at(-1).month,12);
    assert.deepEqual(h.exports[0].events,[]);
  });
}

test("shared renderer does not launch a late default elevation request",()=>{
  assert.doesNotMatch(widget,/getTerrainElevation|elevationChanged/);
});

test("shared festival devotional guidance is consistent and restricted to its own event types",()=>{
  for(const source of [widget]){
    const start=source.indexOf("  function festivalPunyaGuidance(item){");
    const end=source.indexOf("  function render(data,year,month,token){",start);
    assert.ok(start>=0&&end>start);
    const guidance=new Function(source.slice(start,end)+"\nreturn festivalPunyaGuidance;")();
    assert.equal(guidance({title:"चन्द्र दर्शन"}),"मुद्गल पुराण (गजाननचरित, 4.6.111–112) में भगवान श्रीगणेश ने शुक्ल द्वितीया को चन्द्रमा के नमस्कार का विधान किया है। द्वितीया के सायंकाल चन्द्रदेव के दर्शन एवं नमस्कार की परम्परा है।");
    assert.match(guidance({title:"चन्द्र दर्शन / माघ गुप्त नवरात्र प्रारंभ"}),/4\.6\.111–112/);
    assert.equal(guidance({title:"चन्द्र दर्शन का निषेध"}),"");
    assert.match(guidance({category:"मन्वादि तिथि"}),/श्राद्ध/);
    assert.match(guidance({category:"युगादि तिथि"}),/अक्षय/);
    // Real catalogue variants, not just synthetic canonical categories.
    const jan2026=JSON.parse(readFileSync(new URL("../data/festivals/2026-01.json",import.meta.url),"utf8"));
    const jan2027=JSON.parse(readFileSync(new URL("../data/festivals/2027-01.json",import.meta.url),"utf8"));
    const makar=jan2026.events.find(item=>item.title==="मकर संक्रांति / सूर्य उत्तरायण प्रारम्भ");
    const dharma=jan2027.events.find(item=>item.title==="धर्मसावर्णि मन्वादि तिथि");
    assert.ok(makar&&dharma);
    assert.match(guidance(makar),/पुण्यकाल/);
    assert.match(guidance(dharma),/श्राद्ध/);
    assert.match(guidance({category:"युग-मन्वादि",title:"रैवत मन्वादि"}),/श्राद्ध/);
    assert.match(guidance({category:"व्रत-पर्व",title:"कुम्भ संक्रान्ति"}),/स्तोत्रात्मक उपासना/);
    assert.equal(guidance({category:"व्रत",title:"मकर संक्रांति से पहले का व्रत"}),"");

    for(const category of ["संक्रांति","संक्रान्ति"]){
      const note=guidance({category});
      assert.match(note,/पुण्यकाल/);
      assert.match(note,/स्तोत्रात्मक उपासना/);
    }
    assert.equal(guidance({category:"व्रत",title:"संक्रांति से पहले का व्रत"}),"");
    assert.equal(guidance({category:"त्योहार",title:"गुड़ी पड़वा / युगादि"}),"");
    assert.equal(guidance({category:"ग्रहण"}),"");
    assert.match(source,/punyaNote\.textContent=punyaGuidance/);
  }
});


test("wrong-month or wrong-year catalog never renders or exports under the requested heading",async()=>{
  const dynamic={date:"2026-11-02",title:"गतिशील पर्व"};
  for(const data of [catalogue([{...approved,date:"2026-12-01"}],12),{...catalogue([approved]),year:2027}]){
    const h=harness(widget,{fetch:async()=>result(data),buildDynamicNavratriEvents:async()=>({events:[dynamic],recognized:true})});
    await h.load();
    assert.deepEqual(h.draws.map(d=>d.events),[[dynamic]]);
    assert.ok(h.exports.every(e=>e.events.length===0));
  }
});

test("invalid individual festival dates are excluded without losing valid cards or calendar exports",async()=>{
  const valid={...approved,title:"एकादशी",category:"एकादशी"};
  const invalid=[null,{...valid,date:"2026-11-31"},{...valid,date:"2026-12-01"},{...valid,date:"2026-11-1"},{...valid,title:"  "}];
  const h=harness(widget,{fetch:async()=>result(catalogue([valid,...invalid]))});
  await h.load();
  assert.ok(h.draws.length>0);
  assert.ok(h.draws.every(d=>d.events.length===1&&d.events[0]===valid));
  assert.deepEqual(h.exports.at(-1).events,[valid]);
});

const partialFixture=()=>({schemaVersion:1,year:2031,status:"partial",completeYear:false,locationScope:"Pithoragarh, India",registeredCount:13,heldCount:1,unboundKeyCount:1,eventCount:12,events:Array.from({length:12},(_,i)=>({date:"2031-"+String(i+1).padStart(2,"0")+"-01",title:"पर्व "+i,description:"पूजन",reviewStatus:"approved"}))});
test("partial public years reuse the annual payload and do not overwrite verified dates or imply complete export",async()=>{
  const h=harness(widget,{isPartialPublishedYear:y=>y===2031,fetch:async()=>result(partialFixture()),buildDynamicNavratriEvents:async()=>{throw Error("must not run");}});
  h.yearSelect.value="2031";h.monthSelect.value="1";await h.load();h.monthSelect.value="2";await h.load();
  assert.equal(h.requests.length,1);assert.match(h.requests[0].url,/partial-2031\.json$/);
  assert.deepEqual(h.draws.map(d=>d.events[0].date),["2031-01-01","2031-02-01"]);
  assert.ok(h.exports.every(e=>e.events.length===0));
});
test("invalid partial-year payload cannot fall back to unverified dates",async()=>{
  let fallback=0;const h=harness(widget,{isPartialPublishedYear:y=>y===2031,fetch:async()=>result({...partialFixture(),status:"approved"}),buildDynamicNavratriEvents:async()=>{fallback++;return emptyNavratri();}});
  h.yearSelect.value="2031";await h.load();assert.equal(fallback,0);assert.deepEqual(h.draws.at(-1).events,[]);
});

test("a selected city gets its own annual dates and month changes reuse the local result",async()=>{
  let city={name:"दिल्ली",lat:28.61,lon:77.21,elevation:216,timeZone:"Asia/Kolkata"},calls=0;
  const h=harness(widget,{isPartialPublishedYear:y=>y===2031,
    getLocalLocation:()=>city,fetch:async()=>result(partialFixture()),
    loadLocalFestivalYear:async(year,location)=>{
      calls++;assert.equal(year,2031);assert.equal(location.name,"दिल्ली");
      const data=partialFixture();data.locationScope=location.name;
      data.events=data.events.map(e=>({...e,date:e.date.slice(0,8)+"02"}));return data;
    }});
  h.yearSelect.value="2031";h.monthSelect.value="1";await h.load();
  h.monthSelect.value="2";await h.load();
  assert.equal(calls,1);assert.equal(h.requests.length,0);
  assert.deepEqual(h.draws.map(d=>d.events[0].date),["2031-01-02","2031-02-02"]);
  city={name:"पिथौरागढ़",lat:29.5828,lon:80.2182,elevation:1650,timeZone:"Asia/Kolkata"};
  await h.load();assert.equal(h.requests.length,1);
  assert.equal(h.draws.at(-1).events[0].date,"2031-02-01");
});
test("a city-specific calculation failure never displays canonical dates for that city",async()=>{
  const h=harness(widget,{isPartialPublishedYear:y=>y===2031,
    getLocalLocation:()=>({name:"मुंबई",lat:19.076,lon:72.877,elevation:14,timeZone:"Asia/Kolkata"}),
    fetch:async()=>result(partialFixture()),loadLocalFestivalYear:async()=>partialFixture()});
  h.yearSelect.value="2031";await h.load();
  assert.equal(h.requests.length,0);assert.deepEqual(h.draws.at(-1).events,[]);
});


test("secondary special calendar waits for the requested month, but explicit special links do not",async()=>{
  const start=widget.indexOf("  let specialCalendar;");
  const end=widget.indexOf("  const partialAnnualCache",start);
  assert.ok(start>=0&&end>start);
  const source=widget.slice(start,end).replace(
    'await import("./monthly-special-punya-kaal.mjs").catch(()=>import("https://ourhindudharm.github.io/Panchang/monthly-special-punya-kaal.mjs"))',
    "await loadModule()");
  assert.ok(source.includes("await loadModule()"));
  function setup(search="",hash=""){
    const calls=[],section={hidden:false};
    const h=new Function("calls","section","search","hash",`
      let requestToken=1;
      const document={getElementById:()=>section},window={location:{search,hash}};
      const yearSelect={value:"2032"},monthSelect={value:"1"};
      const getLocalLocation=()=>({}),eventsEl={};
      const loadModule=async()=>{calls.push("import");return {createMonthlySpecialCalendar:()=>()=>calls.push("render")}};
      `+source+`
      return {schedule:scheduleSpecialPunyaKaal,navigate:()=>++requestToken};
    `)(calls,section,search,hash);
    return {...h,calls,section};
  }
  let release;
  const layout=new Promise(resolve=>{release=resolve;});
  const normal=setup();
  const pending=normal.schedule(2032,1,layout,1);
  assert.equal(normal.section.hidden,true);
  await Promise.resolve();
  assert.deepEqual(normal.calls,[]);
  release();await pending;
  assert.deepEqual(normal.calls,["import","render"]);
  let releaseOld;
  const stale=setup(),oldLayout=new Promise(resolve=>{releaseOld=resolve;});
  const old=stale.schedule(2032,1,oldLayout,1);
  stale.navigate();releaseOld();await old;
  assert.deepEqual(stale.calls,[]);
  const focused=setup("?year=2032&month=01&special=mahapat");
  await focused.schedule(2032,1,new Promise(()=>{}),1);
  assert.deepEqual(focused.calls,["import","render"]);
});
