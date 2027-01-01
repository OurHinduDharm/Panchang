import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {assembleBoundFestivalBatch, assembleSeasonalFestivalBatch, calculateBoundFestivalOccurrences, calculateSeasonalFestivalOccurrences, calculatePermanentFestivalOccurrences, auditPermanentFestivalCoverage, assemblePermanentFestivalBatch} from "../scripts/calculate-bound-festival-occurrences.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {assembleCalculatedFestivalYear,assembleHybridFestivalYear,getHybridFestivalMonth,expandCompactFestivalExceptions,expandCompactAutomaticFestivalRecords} from "../scripts/assemble-hybrid-festival-year.mjs";
const year=2031;
const plan={year,status:"approved",records:[{occurrenceId:"a",mode:"automatic"},{occurrenceId:"b",mode:"exception"}]};
const automatic={year,records:[{occurrenceId:"a",reviewStatus:"approved",publishable:true,ruleId:"rule",ruleVersion:"1",reviewEvidence:"checked",event:{date:"2031-02-03",title:"मासिक व्रत",description:"पुराना विवरण",articleUrl:"https://example.com/article",muhurtaRule:"existing-rule",diagnostics:"internal"}}]};
const exceptions={year,records:[{occurrenceId:"b",reviewStatus:"approved",publishable:true,reviewEvidence:"checked",decisionSource:"verified source",exceptionReason:"complex rule",event:{date:"2031-02-03",title:"विशेष पर्व"}}]};
const build=(overrides={})=>assembleHybridFestivalYear({year,plan,automatic,exceptions,...overrides});
test("one annual snapshot merges independently approved inputs without leaking review notes",()=>{
 const {annual,report}=build();
 assert.equal(report.status,"approved");
 assert.equal(annual.eventCount,2);
 assert.equal(annual.events[0].date,"2031-02-03");
 assert.ok(annual.events.every(e=>e.dateLabel==="3 फरवरी"&&e.reviewStatus==="approved"));
 const a=annual.events.find(e=>e.title==="मासिक व्रत");
 assert.equal(a.description,"पुराना विवरण");
 assert.equal(a.articleUrl,"https://example.com/article");
 assert.equal(a.muhurtaRule,"existing-rule");
 assert.ok(!("diagnostics" in a)&&!("reviewEvidence" in a));
});
test("missing or unapproved exceptions block the entire public snapshot",()=>{
 assert.equal(build({exceptions:{year,records:[]}}).annual,null);
 assert.equal(build({plan:{...plan,status:"needs-review"}}).annual,null);
 assert.equal(build({automatic:{year,records:[{...automatic.records[0],reviewStatus:"needs-review"}]}}).annual,null);
});
test("reject conflicting ownership, duplicate IDs, unexpected rows and dates from another year",()=>{
 assert.equal(build({exceptions:{year,records:[...exceptions.records,automatic.records[0]]}}).annual,null);
 assert.throws(()=>build({automatic:{year,records:[automatic.records[0],automatic.records[0]]}}));
 assert.equal(build({exceptions:{year,records:[...exceptions.records,{...exceptions.records[0],occurrenceId:"c"}]}}).annual,null);
 assert.equal(build({automatic:{year,records:[{...automatic.records[0],event:{...automatic.records[0].event,date:"2030-02-03"}}]}}).annual,null);
 assert.equal(build({automatic:{year,records:[{...automatic.records[0],event:{...automatic.records[0].event,date:"2031-02-30"}}]}}).annual,null);
 assert.throws(()=>build({exceptions:{...exceptions,year:2032}}));
});

test("monthly view uses the same approved in-memory annual result without another stored file",()=>{
 const result=build();
 const month=getHybridFestivalMonth(result,2031,2);
 assert.equal(month.monthName,"फरवरी");
 assert.equal(month.events.length,2);
 month.events[0].title="modified";
 assert.notEqual(result.annual.events[0].title,"modified");
 assert.deepEqual(getHybridFestivalMonth(result,2031,3).events,[]);
 assert.equal(getHybridFestivalMonth(build({exceptions:{year,records:[]}}),2031,2),null);
 assert.equal(getHybridFestivalMonth(result,2032,2),null);
 assert.equal(getHybridFestivalMonth({...result,annual:{...result.annual,eventCount:99}},2031,2),null);
 assert.throws(()=>getHybridFestivalMonth(result,2031,13));
});

test("multi-day event end dates survive annual assembly and invalid ranges are rejected",()=>{
 const record=exceptions.records[0];
 const withEnd=endDate=>({year,records:[{...record,event:{...record.event,endDate}}]});
 const result=build({exceptions:withEnd("2031-02-06")});
 assert.equal(result.annual.events.find(e=>e.title==="विशेष पर्व").endDate,"2031-02-06");
 assert.equal(getHybridFestivalMonth(result,2031,2).events.find(e=>e.title==="विशेष पर्व").endDate,"2031-02-06");
 for(const invalid of ["2031-02-01","2031-02-30","2033-01-01"])assert.equal(build({exceptions:withEnd(invalid)}).annual,null);
});

test("compact exceptions use exact shared content keys and contain no repeated descriptions",()=>{
 const catalogue={templates:[{key:"special",title:"विशेष पर्व",category:"पर्व",description:"साझा धार्मिक विवरण",articleUrl:"https://example.com/article",muhurtaRule:"shared-rule"}]};
 const compact={schemaVersion:1,year,records:[{occurrenceId:"b",contentKey:"special",date:"2031-02-03",endDate:"2031-02-04",hinduTithi:"माघ शुक्ल नवमी",reviewStatus:"approved",publishable:true,reviewEvidence:"checked",decisionSource:"verified",exceptionReason:"complex"}]};
 const expanded=expandCompactFestivalExceptions({year,exceptions:compact,catalogue});
 const result=build({exceptions:expanded});
 const event=result.annual.events.find(e=>e.title==="विशेष पर्व");
 assert.equal(event.description,"साझा धार्मिक विवरण");
 assert.equal(event.articleUrl,"https://example.com/article");
 assert.equal(event.muhurtaRule,"shared-rule");
 assert.equal(event.hinduTithi,"माघ शुक्ल नवमी");
 assert.equal(event.endDate,"2031-02-04");
 assert.ok(!Object.hasOwn(compact.records[0],"description"));
 const withRow=change=>({...compact,records:[{...compact.records[0],...change}]});
 assert.throws(()=>expandCompactFestivalExceptions({year,exceptions:withRow({contentKey:"unknown"}),catalogue}));
 assert.throws(()=>expandCompactFestivalExceptions({year,exceptions:withRow({description:"override"}),catalogue}));
 assert.throws(()=>expandCompactFestivalExceptions({year,exceptions:withRow({date:"2031-02-30"}),catalogue}));
 assert.throws(()=>expandCompactFestivalExceptions({year,exceptions:compact,catalogue:{templates:[catalogue.templates[0],catalogue.templates[0]]}}));
 const pending=expandCompactFestivalExceptions({year,exceptions:withRow({reviewStatus:"needs-review",publishable:false}),catalogue});
 assert.equal(build({exceptions:pending}).annual,null);
});

test("both automatic and exception cards inherit edited text without changing approved dates or rules",()=>{
 const catalogue={templates:[
   {key:"stable-a",title:"मासिक व्रत",description:"पुराना विवरण",muhurtaRule:"shared-rule"},
   {key:"stable-b",title:"विशेष पर्व",description:"पुराना विशेष विवरण"}
 ]};
 const auto={schemaVersion:1,year,records:[{occurrenceId:"a",contentKey:"stable-a",date:"2031-02-03",reviewStatus:"approved",publishable:true,reviewEvidence:"checked",ruleId:"rule",ruleVersion:"1"}]};
 const manual={schemaVersion:1,year,records:[{occurrenceId:"b",contentKey:"stable-b",date:"2031-02-03",reviewStatus:"approved",publishable:true,reviewEvidence:"checked",decisionSource:"verified",exceptionReason:"complex"}]};
 const render=()=>build({automatic:expandCompactAutomaticFestivalRecords({year,automatic:auto,catalogue}),exceptions:expandCompactFestivalExceptions({year,exceptions:manual,catalogue})});
 const before=render();
 catalogue.templates[0].title="संशोधित मासिक व्रत";
 catalogue.templates[0].description="नया विवरण";
 catalogue.templates[0].articleUrl="https://example.com/new-article";
 catalogue.templates[1].description="नया विशेष विवरण";
 const after=render();
 assert.equal(after.report.status,"approved");
 const edited=after.annual.events.find(e=>e.title==="संशोधित मासिक व्रत");
 assert.equal(edited.description,"नया विवरण");
 assert.equal(edited.articleUrl,"https://example.com/new-article");
 assert.equal(edited.date,"2031-02-03");
 assert.equal(edited.muhurtaRule,"shared-rule");
 assert.equal(after.annual.events.find(e=>e.title==="विशेष पर्व").description,"नया विशेष विवरण");
 assert.deepEqual(after.annual.events.map(e=>e.date),before.annual.events.map(e=>e.date));
 assert.equal(auto.records[0].ruleId,"rule");
 assert.equal(before.annual.events.find(e=>e.title==="मासिक व्रत").description,"पुराना विवरण");
 const unapproved={...auto,records:[{...auto.records[0],autoApproved:true}]};
 assert.equal(build({automatic:expandCompactAutomaticFestivalRecords({year,automatic:unapproved,catalogue}),exceptions:expandCompactFestivalExceptions({year,exceptions:manual,catalogue})}).annual,null);
 assert.throws(()=>expandCompactAutomaticFestivalRecords({year,automatic:{...auto,records:[{...auto.records[0],title:"duplicate copy"}]},catalogue}));
});

const directInputs=()=>{
 const contentKey="stable-a",ruleId="verified-rule",ruleVersion="1";
 const binding={contentKey,ruleId,ruleVersion,source:"permanent source decision"};
 const slot={occurrenceId:"a",mode:"automatic",contentKey,ruleId,ruleVersion};
 const record={occurrenceId:"a",contentKey,ruleId,ruleVersion,date:"2031-02-03",selectedDate:"2031-02-03",calculationStatus:"selected",calculationEvidence:"complete local ritual window"};
 return {year,inventory:{year,records:[slot]},automatic:{year,records:[record]},exceptions:{year,records:[]},
  catalogue:{templates:[{key:contentKey,title:"मासिक व्रत",description:"साझा विवरण",articleUrl:"https://example.com/article"}]},ruleBindings:[binding]};
};
test("permanent rule bindings assemble a new year without annual approval markers",()=>{
 const input=directInputs();
 const result=assembleCalculatedFestivalYear(input);
 assert.equal(result.report.status,"approved");
 assert.equal(result.annual.eventCount,1);
 assert.equal(result.annual.events[0].description,"साझा विवरण");
 assert.equal(result.annual.events[0].showReviewStatus,false);
 assert.equal(result.annual.calculationCoverage,"scoped");
 assert.equal(getHybridFestivalMonth(result,2031,2),null);
 assert.equal(input.automatic.records[0].reviewStatus,undefined);
 assert.equal(input.inventory.status,undefined);
});
test("calculated Pradosha title uses all seven local weekdays and both pakshas without changing content identity",()=>{
 const weekdays=["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"];
 for(const paksha of ["शुक्ल","कृष्ण"]){
  for(let i=0;i<7;i++){
   const input=directInputs(),date="2031-01-"+String(5+i).padStart(2,"0");
   const contentKey=weekdays[i]+" प्रदोष व्रत",ruleId="pradosh-trayodashi";
   const common={contentKey,ruleId};
   const occurrenceId=ruleId+"::"+(paksha==="शुक्ल"?12:27)+"::"+date;
   Object.assign(input.inventory.records[0],common,{occurrenceId});
   Object.assign(input.automatic.records[0],common,{occurrenceId,date,selectedDate:date,hinduTithi:paksha+" त्रयोदशी"});
   Object.assign(input.ruleBindings[0],common);
   input.catalogue.templates[0]={key:contentKey,title:contentKey,description:"साझा विवरण",muhurtaRule:"pradosh-kala"};
   const original=structuredClone(input);
   const result=assembleCalculatedFestivalYear(input);
   assert.equal(result.annual.events[0].title,weekdays[i]+" "+paksha+" प्रदोष व्रत");
   assert.equal(result.annual.events[0].description,"साझा विवरण");
   assert.equal(result.annual.events[0].muhurtaRule,"pradosh-kala");
   assert.equal(result.annual.events[0].articleUrl,undefined);
   assert.deepEqual(input,original);
   input.automatic.records[0].hinduTithi="त्रयोदशी";
   assert.equal(assembleCalculatedFestivalYear(input).annual,null);
   input.automatic.records[0].hinduTithi=(paksha==="शुक्ल"?"कृष्ण":"शुक्ल")+" त्रयोदशी";
   assert.equal(assembleCalculatedFestivalYear(input).annual,null);
   Object.assign(input.automatic.records[0],{hinduTithi:paksha+" त्रयोदशी",date:"2031-01-12",selectedDate:"2031-01-12"});
   if(i!==0)assert.equal(assembleCalculatedFestivalYear(input).annual,null);
  }
 }
});

test("direct annual reader requires independent agreement and a card in all twelve months",()=>{
 const input=directInputs();
 const {mode,contentKey,ruleId,ruleVersion}=input.inventory.records[0];
 // This synthetic reference is enumerated from its calendar, never its candidate rows.
 const independentInventory={year,records:Array.from({length:12},(_,i)=>
  ({occurrenceId:"cycle-"+(i+1),mode,contentKey,ruleId,ruleVersion}))};
 const row=input.automatic.records[0];
 input.inventory.records=Array.from({length:12},(_,i)=>
  ({occurrenceId:"cycle-"+(i+1),mode,contentKey,ruleId,ruleVersion}));
 input.automatic.records=input.inventory.records.map(({occurrenceId},i)=>{
  const date=year+"-"+String(i+1).padStart(2,"0")+"-03";
  return {...row,occurrenceId,date,selectedDate:date};
 });
 const run=(reference=independentInventory)=>assembleCalculatedFestivalYear({...input,independentInventory:reference});
 assert.equal(getHybridFestivalMonth(run(input.inventory),year,1),null);
 assert.equal(run({...independentInventory,year:2032}).annual,null);
 assert.throws(()=>run({...independentInventory,records:[...independentInventory.records,independentInventory.records[0]]}),/duplicate occurrence ID/);
 const full=run();
 assert.equal(full.annual.calculationCoverage,"independently-matched");
 assert.equal(getHybridFestivalMonth(full,year,1).events[0].date,"2031-01-03");
 assert.equal(getHybridFestivalMonth(full,year,12).events[0].date,"2031-12-03");
 const changed=structuredClone(independentInventory);
 changed.records[0].ruleVersion="2";
 assert.ok(run(changed).report.issues.some(issue=>issue.reason==="independent-occurrence-binding-mismatch"));
 const cancelled=input.inventory.records.shift(), output=input.automatic.records.shift();
 assert.deepEqual(run().report.issues,[{occurrenceId:cancelled.occurrenceId,reason:"missing-independently-expected-occurrence"}]);
 const incomplete={year,records:independentInventory.records.slice(1)};
 assert.deepEqual(run(incomplete).report.issues,[{reason:"annual-month-coverage-incomplete"}]);
 input.inventory.records.unshift(cancelled);
 input.automatic.records.unshift(output);
 assert.deepEqual(run(incomplete).report.issues,[{occurrenceId:cancelled.occurrenceId,reason:"occurrence-outside-independent-inventory"}]);
});

test("direct annual path rejects unresolved, missing, changed and extra calculations",()=>{
 const input=directInputs(),row=input.automatic.records[0];
 const run=change=>assembleCalculatedFestivalYear({...input,...change});
 assert.equal(run({ruleBindings:[]}).annual,null);
 assert.equal(run({ruleBindings:[{...input.ruleBindings[0],ruleVersion:"2"}]}).annual,null);
 for(const change of [{calculationStatus:"manual-review"},{publishable:false},{selectedDate:"2031-02-04"},
  {calculationEvidence:""},{contentKey:"wrong"},{date:"2030-02-03"}]){
  assert.equal(run({automatic:{year,records:[{...row,...change}]}}).annual,null);
 }
 assert.equal(run({automatic:{year,records:[]}}).annual,null);
 assert.equal(run({automatic:{year,records:[row,{...row,occurrenceId:"extra"}]}}).annual,null);
 assert.equal(run({exceptions:{year,records:[exceptions.records[0]]}}).annual,null);
});


test("direct exceptions must match inventory content key and inherit shared content",()=>{
 const input=directInputs();
 input.catalogue.templates.push({key:"special",title:"विशेष पर्व",description:"साझा विवरण"},
  {key:"other",title:"दूसरा पर्व",description:"दूसरा विवरण"});
 input.inventory.records.push({occurrenceId:"b",mode:"exception",contentKey:"special"});
 const row={occurrenceId:"b",contentKey:"special",date:"2031-02-04",reviewStatus:"approved",
  publishable:true,reviewEvidence:"checked",decisionSource:"verified source",exceptionReason:"complex"};
 const run=(records, schemaVersion=1)=>assembleCalculatedFestivalYear({...input,exceptions:{year,schemaVersion,records}});
 const accepted=run([row]);
 assert.equal(accepted.annual.eventCount,2);
 assert.equal(accepted.annual.events.find(e=>e.title==="विशेष पर्व").description,"साझा विवरण");
 input.catalogue.templates[1].description="नया साझा विवरण";
 assert.equal(run([row]).annual.events.find(e=>e.title==="विशेष पर्व").description,"नया साझा विवरण");
 assert.equal(run([{...row,contentKey:"other"}]).annual,null);
 assert.equal(run([]).annual,null);
 assert.equal(run([row],0).annual,null);
 assert.equal(run([row,{...row,occurrenceId:"extra"}]).annual,null);
 assert.equal(run([{...row,reviewStatus:"needs-review"}]).annual,null);
 assert.throws(()=>run([{...row,description:"override"}]));
});

test("direct calculations reject excluded tradition even when projection drops its metadata",()=>{
 for(const target of ["template","slot","binding","row"]){
  const input=directInputs();
  const object={template:input.catalogue.templates[0],slot:input.inventory.records[0],binding:input.ruleBindings[0],row:input.automatic.records[0]}[target];
  object.tradition="ISKCON";
  assert.equal(assembleCalculatedFestivalYear(input).annual,null,target);
 }
});

test("fourteen permanent Manvadi bindings match the actual shared catalogue without yearly approvals",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {getPermanentManvadiBindings}=await import("../scripts/permanent-festival-rule-bindings.mjs");
 const catalogue=JSON.parse(await readFile(new URL("../data/festival-content-master.json",import.meta.url),"utf8"));
 const bindings=getPermanentManvadiBindings(catalogue);
 assert.equal(bindings.length,14);
 assert.equal(new Set(bindings.map(b=>b.contentKey)).size,14);
 assert.equal(bindings.filter(b=>b.selector.window==="purvahna").length,12);
 assert.deepEqual(bindings.filter(b=>b.selector.window==="aparahna").map(b=>b.selector.amantaMonth),["श्रावण","फाल्गुन"]);
 assert.ok(bindings.every(b=>b.selector.monthKind==="both"&&b.source&&b.ruleVersion==="1"&&!Object.hasOwn(b,"date")&&!Object.hasOwn(b,"year")));
 const daksha=bindings.find(b=>b.contentKey==="दक्षसावर्णि मन्वादि तिथि");
 assert.equal(daksha.selector.month,"आश्विन");assert.equal(daksha.selector.tithiIndex,8);
 const template=catalogue.templates.find(t=>t.key===daksha.contentKey);
 assert.throws(()=>getPermanentManvadiBindings({...catalogue,templates:catalogue.templates.filter(t=>t!==template)}));
 assert.throws(()=>getPermanentManvadiBindings({...catalogue,templates:[...catalogue.templates,template]}));
 assert.throws(()=>getPermanentManvadiBindings({...catalogue,templates:catalogue.templates.map(t=>t===template?{...t,title:"changed"}:t)}));
 bindings[0].selector.month="changed";
 assert.equal(getPermanentManvadiBindings(catalogue)[0].selector.month,"चैत्र");
});

const readFestivalFixture = async path => JSON.parse(await readFile(new URL("../" + path, import.meta.url)));
const sharedFestivalCatalogue = () => readFestivalFixture("data/festival-content-master.json");
const targetFestivalPanchanga = year => readFestivalFixture("data/ohd-annual-panchang-review-" + year + ".json");

test("permanent Yama Dvitiya binding calculates target years without annual approval", async () => {
  const catalogue = await sharedFestivalCatalogue();
  for (const date of ["2026-11-11", "2030-10-28", "2031-11-16"]) {
    const year = Number(date.slice(0, 4));
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const input = calculateBoundFestivalOccurrences({year, dailyPanchang, catalogue});
    const slot = input.inventory.records.find(row => row.contentKey === "भाई दूज");
    assert.equal(slot.ruleId, "dharmasindhu-yama-dvitiya");
    assert.equal(input.automatic.records.find(row => row.occurrenceId === slot.occurrenceId).selectedDate, date);
    const {events} = assembleBoundFestivalBatch({year, dailyPanchang, catalogue});
    assert.equal(events.find(event => event.title === "भाई दूज").date, date);
  }
});

test("permanent binding keeps missing tithi evidence visible to the assembler", async () => {
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  assert.throws(() => calculateBoundFestivalOccurrences({year, dailyPanchang: dailyPanchang.slice(1), catalogue}), /consecutive/);
  const missingTithis = dailyPanchang.map(day => day.date === "2031-11-16" ? {...day, tithiIntervals: []} : day);
  const input = calculateBoundFestivalOccurrences({year, dailyPanchang: missingTithis, catalogue});
  const slot = input.inventory.records.find(row => row.contentKey === "भाई दूज");
  assert.equal(input.automatic.records.find(row => row.occurrenceId === slot.occurrenceId).calculationStatus, "unresolved");
  const {events, report} = assembleBoundFestivalBatch({year, dailyPanchang: missingTithis, catalogue});
  assert.equal(events, null);
  assert.ok(report.issues.some(row => row.occurrenceId === slot.occurrenceId));
});

test("permanent Kartika Govatsa binding uses the unique Pradosha and excludes Bhadrapada Bachh Baras", async () => {
  const catalogue = await sharedFestivalCatalogue();
  for (const [year, date] of [[2030, "2030-10-23"], [2031, "2031-11-11"]]) {
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const input = calculateBoundFestivalOccurrences({year, dailyPanchang, catalogue});
    const {events} = assembleBoundFestivalBatch({year, dailyPanchang, catalogue});
    const event = events.find(event => event.title === "गोवत्स द्वादशी व्रत");
    assert.equal(event.date, date);
    assert.equal(event.muhurtaRule, "govatsa-dwadashi-pradosh-kala");
    assert.ok(!input.inventory.records.some(row => row.contentKey === "बछ बारस गोवत्स द्वादशी"));
  }
});

test("permanent Karaka binding calculates the fast independently of the Sankashti card and puja rule", async () => {
  const catalogue = await sharedFestivalCatalogue();
  for (const [year, date] of [[2030, "2030-10-15"], [2031, "2031-11-02"]]) {
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const {events} = assembleBoundFestivalBatch({year, dailyPanchang, catalogue});
    const event = events.find(event => event.title === "करवा चौथ");
    assert.equal(event.date, date);
    assert.equal(event.muhurtaRule, "karwa-chauth-puja");
    assert.ok(!events.some(event => event.title.includes("वक्रतुण्ड संकष्टी")));

    const missingMoonrise = dailyPanchang.map(day => day.date === date ? {...day, moonrise: null} : day);
    const incomplete = calculateBoundFestivalOccurrences({year, dailyPanchang: missingMoonrise, catalogue});
    assert.equal(incomplete.automatic.records.find(row => row.contentKey === "करवा चौथ").calculationStatus, "unresolved");
    assert.equal(assembleBoundFestivalBatch({year, dailyPanchang: missingMoonrise, catalogue}).events, null);
  }
});

test("the permanent batch cannot be served as a complete public year", async () => {
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const batch = assembleBoundFestivalBatch({year, dailyPanchang, catalogue});
  const {inventory} = calculateBoundFestivalOccurrences({year, dailyPanchang, catalogue});
  assert.equal(batch.events.length, inventory.records.length);
  assert.equal(getHybridFestivalMonth(batch, year, 11), null);
  const missing = {...catalogue, templates: catalogue.templates.filter(card => card.key !== "भाई दूज")};
  assert.throws(() => assembleBoundFestivalBatch({year, dailyPanchang, catalogue: missing}), /भाई दूज/);
});

async function assertMahalayaDates(title, dates) {
  const catalogue = await sharedFestivalCatalogue();
  for (const date of dates) {
    const year = Number(date.slice(0, 4));
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const batch = assembleBoundFestivalBatch({year, dailyPanchang, catalogue});
    assert.equal(batch.events?.find(event => event.title === title)?.date, date, year + " " + title);
  }
}

test("permanent Maha Bharani selects the local Bharani Aparahna in 2026–2031", async () => {
  await assertMahalayaDates("महा भरणी श्राद्ध", [
    "2026-09-29", "2027-09-20", "2028-09-09", "2029-09-26", "2030-09-16", "2031-10-03"
  ]);
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const incomplete = dailyPanchang.map(day => day.date === "2031-10-03" ? {...day, nakshatraIntervals: []} : day);
  const {inventory, automatic} = calculateBoundFestivalOccurrences({year, dailyPanchang: incomplete, catalogue});
  const slot = inventory.records.find(row => row.contentKey === "महा भरणी श्राद्ध");
  assert.equal(automatic.records.find(row => row.occurrenceId === slot.occurrenceId).calculationStatus, "unresolved");
  assert.equal(assembleBoundFestivalBatch({year, dailyPanchang: incomplete, catalogue}).events, null);
});

test("permanent Sarvapitri selects its own Amavasya Aparahna in 2026–2031", async () => {
  await assertMahalayaDates("सर्वपितृ अमावस्या", [
    "2026-10-10", "2027-09-29", "2028-09-18", "2029-10-07", "2030-09-27", "2031-10-15"
  ]);
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const incomplete = dailyPanchang.map(day => day.date === "2031-10-14" ? {...day, tithiIntervals: []} : day);
  const {automatic} = calculateBoundFestivalOccurrences({year, dailyPanchang: incomplete, catalogue});
  assert.equal(automatic.records.find(row => row.contentKey === "सर्वपितृ अमावस्या").calculationStatus, "unresolved");
});

test("permanent Dwadashi Shraddha selects regular Mahalaya Aparahna in 2026–2031", async () => {
  await assertMahalayaDates("द्वादशी श्राद्ध", [
    "2026-10-07", "2027-09-27", "2028-09-15", "2029-10-04", "2030-09-24", "2031-10-12"
  ]);
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const incomplete = dailyPanchang.map(day => day.date === "2031-10-12" ? {...day, tithiIntervals: []} : day);
  const {automatic} = calculateBoundFestivalOccurrences({year, dailyPanchang: incomplete, catalogue});
  const dwadashi = automatic.records.find(row => row.contentKey === "द्वादशी श्राद्ध");
  assert.equal(dwadashi.calculationStatus, "unresolved");
  assert.equal(dwadashi.selectedDate, undefined);
});

test("permanent Chaturthi Shraddha uses the ordinary Mahalaya rule in 2026–2031", async () => {
  await assertMahalayaDates("चतुर्थी श्राद्ध", [
    "2026-09-30", "2027-09-19", "2028-09-07", "2029-09-26", "2030-09-15", "2031-10-04"
  ]);
});

test("permanent Panchami Shraddha uses the ordinary Mahalaya rule in 2026–2031", async () => {
  await assertMahalayaDates("पंचमी श्राद्ध", [
    "2026-09-30", "2027-09-20", "2028-09-09", "2029-09-27", "2030-09-16", "2031-10-05"
  ]);
});

test("permanent Ekadashi Shraddha uses the ordinary Mahalaya rule in 2026–2031", async () => {
  await assertMahalayaDates("एकादशी श्राद्ध", [
    "2026-10-06", "2027-09-26", "2028-09-15", "2029-10-03", "2030-09-23", "2031-10-11"
  ]);
});

test("permanent Trayodashi Shraddha uses the ordinary Mahalaya rule in 2026–2031", async () => {
  await assertMahalayaDates("त्रयोदशी श्राद्ध", [
    "2026-10-08", "2027-09-28", "2028-09-16", "2029-10-05", "2030-09-25", "2031-10-13"
  ]);
});

const seasonalRequire = createRequire(import.meta.url);

async function assertSeasonalDates(title, dates) {
  const astronomy = seasonalRequire("astronomy-engine");
  const catalogue = await sharedFestivalCatalogue();
  for (const date of dates) {
    const year = Number(date.slice(0, 4));
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const batch = assembleSeasonalFestivalBatch({year, dailyPanchang, catalogue, astronomy});
    assert.ok(batch.events, JSON.stringify(batch.report.issues));
    assert.equal(batch.events.find(event => event.title === title)?.date, date, year + " " + title);
  }
}

test("permanent Ratha Saptami uses the existing Arunodaya rule in 2026–2031", async () => {
  await assertSeasonalDates("रथ सप्तमी / सूर्य जयंती", [
    "2026-01-25", "2027-02-13", "2028-02-03", "2029-01-22", "2030-02-09", "2031-01-29"
  ]);
});

test("Bind Shravana Nag Panchami to the existing muhurta precedence in 2026–2031", async () => {
  await assertSeasonalDates("नाग पंचमी", [
    "2026-08-17", "2027-08-06", "2028-07-26", "2029-08-14", "2030-08-04", "2031-07-24"
  ]);
});

test("Bind Matangi Jayanti to the owner-selected regular sunrise rule in 2026–2031", async () => {
  await assertSeasonalDates("श्री मातंगी महाविद्या जयन्ती", [
    "2026-04-20", "2027-05-09", "2028-04-27", "2029-05-16", "2030-05-05", "2031-04-24"
  ]);
});

test("Bind independent Varaha Jayanti to the existing Aparahna decision in 2026–2031", async () => {
  await assertSeasonalDates("वराह अवतार जयंती", [
    "2026-09-13", "2027-09-03", "2028-08-22", "2029-09-10", "2030-08-31", "2031-09-19"
  ]);
});

test("Bind Meena Sankranti when ingress and punya kala agree in 2026–2031", async () => {
  await assertSeasonalDates("मीन संक्रांति", [
    "2026-03-15", "2027-03-15", "2028-03-14", "2029-03-14", "2030-03-15", "2031-03-15"
  ]);
});

test("Bind Varalakshmi Vrat to the verified Shravana Friday rule in 2026–2031", async () => {
  await assertSeasonalDates("वरलक्ष्मी व्रत", [
    "2026-08-28", "2027-08-13", "2028-08-04", "2029-08-24", "2030-08-09", "2031-08-01"
  ]);
});

test("Bind standalone Parashurama Jayanti to the Dharmasindhu first yama in 2026–2031", async () => {
  await assertSeasonalDates("परशुराम जयंती", [
    "2026-04-19", "2027-05-08", "2028-04-27", "2029-05-16", "2030-05-05", "2031-04-24"
  ]);
});

test("Bind Vikata Sankashti to the existing complete moonrise decision in 2026–2031", async () => {
  await assertSeasonalDates("विकट संकष्टी चतुर्थी", [
    "2026-04-05", "2027-04-24", "2028-04-12", "2029-05-01", "2030-04-21", "2031-04-10"
  ]);
});

test("Bind the first Shravana Somvar to the regular month weekday rule in 2026–2031", async () => {
  await assertSeasonalDates("प्रथम श्रावण सोमवार", [
    "2026-08-03", "2027-07-19", "2028-07-10", "2029-07-30", "2030-07-22", "2031-07-07"
  ]);
});


test("ten seasonal rules keep the venue-bound Radha Kund calculation incomplete without venue ephemeris", async () => {
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const input = calculateSeasonalFestivalOccurrences({year, dailyPanchang, catalogue});
  assert.equal(input.ruleBindings.length, 10);
  assert.equal(new Set(input.ruleBindings.map(binding => binding.ruleId)).size, 10);
  const unresolved = input.automatic.records.filter(record => record.calculationStatus === "unresolved");
  assert.deepEqual(unresolved.map(record => record.contentKey), ["राधाकुण्ड स्नान"]);
  assert.equal(assembleSeasonalFestivalBatch({year, dailyPanchang, catalogue}).events, null);
});

test("Bind Radha Kund Snan to the approved venue Nishita decision in 2026–2031", async () => {
  await assertSeasonalDates("राधाकुण्ड स्नान", [
    "2026-11-01", "2027-10-22", "2028-10-11", "2029-10-30", "2030-10-19", "2031-11-06"
  ]);
});

test("first Shravana Monday requires an evidenced Purnimanta start and end", async () => {
  const year = 2027;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const calculate = days => calculateSeasonalFestivalOccurrences({year, dailyPanchang: days, catalogue})
    .automatic.records.find(record => record.contentKey === "प्रथम श्रावण सोमवार");

  const firstDay = "2027-07-19";
  const missingStart = dailyPanchang.map(day => day.date === firstDay
    ? {...day, sunriseTithi: {...day.sunriseTithi, masa: "आषाढ़"}} : day);
  const missingEnd = dailyPanchang.map(day => day.date === "2027-08-17"
    ? {...day, sunriseTithi: {...day.sunriseTithi, masa: "भाद्रपद"}} : day);
  const adhikaOnly = dailyPanchang.map(day => day.sunriseTithi?.masa === "श्रावण"
    ? {...day, sunriseTithi: {...day.sunriseTithi, masa: "अधिक श्रावण"}} : day);
  for (const days of [missingStart, missingEnd, adhikaOnly]) {
    assert.equal(calculate(days).calculationStatus, "unresolved");
  }

  const missingWeekday = dailyPanchang.map(day => day.date === firstDay ? {...day, weekday: null} : day);
  assert.equal(calculate(missingWeekday).selectedDate, firstDay);
});

test("Varalakshmi holds a Friday sunrise cutoff even without weekday metadata", async () => {
  const year = 2026;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const date = "2026-08-28";
  const calculate = days => calculateSeasonalFestivalOccurrences({year, dailyPanchang: days, catalogue})
    .automatic.records.find(record => record.contentKey === "वरलक्ष्मी व्रत");
  const withPurnimaAfterSunrise = ms => dailyPanchang.map(day => {
    if (day.date !== date) return day;
    const end = new Date(Date.parse(day.sunrise) + ms).toISOString();
    const [purnima, pratipada] = day.tithiIntervals;
    return {...day, weekday: null, sunriseTithi: {...day.sunriseTithi, tithiEndTime: end},
      tithiIntervals: [{...purnima, endTime: end}, {...pratipada, startTime: end}]};
  });

  assert.equal(calculate(withPurnimaAfterSunrise(30000)).calculationStatus, "unresolved");
  assert.equal(calculate(withPurnimaAfterSunrise(60000)).calculationStatus, "unresolved");
  assert.equal(calculate(withPurnimaAfterSunrise(61000)).selectedDate, date);

  const adhikaOnly = dailyPanchang.map(day => day.sunriseTithi?.masa === "श्रावण"
    ? {...day, masa: "अधिक श्रावण", sunriseTithi: {...day.sunriseTithi, masa: "अधिक श्रावण"}} : day);
  assert.equal(calculate(adhikaOnly).calculationStatus, "unresolved");
});

test("permanent lunar bindings retain unresolved decisions when a neighboring tithi partition is missing", async () => {
  const year = 2030;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  for (const [contentKey, missingDate] of [
    ["रथ सप्तमी / सूर्य जयंती", "2030-02-10"],
    ["नाग पंचमी", "2030-08-03"],
    ["वराह अवतार जयंती", "2030-08-30"],
    ["परशुराम जयंती", "2030-05-06"]
  ]) {
    const incomplete = dailyPanchang.map(day => day.date === missingDate ? {...day, tithiIntervals: []} : day);
    const {automatic} = calculateSeasonalFestivalOccurrences({year, catalogue, dailyPanchang: incomplete});
    const record = automatic.records.find(row => row.contentKey === contentKey);
    assert.equal(record.calculationStatus, "unresolved", contentKey);
    assert.equal(record.selectedDate, undefined, contentKey);
  }
});

test("unified permanent batch preserves every independently calculated rule in 2026–2031", async () => {
  const catalogue = await sharedFestivalCatalogue();
  const astronomy = seasonalRequire("astronomy-engine");
  for (let year = 2026; year <= 2031; year++) {
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const input = {year, dailyPanchang, catalogue, astronomy};
    const bound = calculateBoundFestivalOccurrences(input);
    const seasonal = calculateSeasonalFestivalOccurrences(input);
    const combined = calculatePermanentFestivalOccurrences(input);
    for (const field of ["inventory", "automatic"]) {
      assert.deepEqual(combined[field].records, [...bound[field].records, ...seasonal[field].records]);
    }
    assert.deepEqual(combined.ruleBindings, [...bound.ruleBindings, ...seasonal.ruleBindings]);
    assert.deepEqual(combined.catalogue.templates, [...bound.catalogue.templates, ...seasonal.catalogue.templates]);
    assert.equal(new Set(combined.inventory.records.map(row => row.occurrenceId)).size, 20);
    const audit = auditPermanentFestivalCoverage(input);
    assert.deepEqual(audit.counts, {expected:20, selected:20, unresolved:0});
    assert.equal(audit.completeYear, false);
    assert.equal(audit.publishable, false);
    assert.ok(audit.catalogueKeysOutsideBatch.length > 0);
    assert.ok(!audit.selected.some(row => audit.catalogueKeysOutsideBatch.includes(row.contentKey)));
    const batch = assemblePermanentFestivalBatch(input);
    assert.equal(batch.events?.length, 20, JSON.stringify(batch.report.issues));
    assert.equal(getHybridFestivalMonth(batch, year, 11), null);
    if (year >= 2030) console.log("PERMANENT_FESTIVAL_COVERAGE=" + JSON.stringify({
      year, counts:audit.counts, selected:audit.selected, unresolved:audit.unresolved,
      catalogueKeysOutsideBatch:audit.catalogueKeysOutsideBatch.length
    }));
  }
});

test("unified permanent coverage does not silently drop unresolved venue or tithi evidence", async () => {
  const year = 2031;
  const catalogue = await sharedFestivalCatalogue();
  const {dailyPanchang} = await targetFestivalPanchanga(year);
  const input = {year, dailyPanchang, catalogue};
  const audit = auditPermanentFestivalCoverage(input);
  assert.deepEqual(audit.counts, {expected:20, selected:19, unresolved:1});
  assert.deepEqual(audit.unresolved.map(row => row.contentKey), ["राधाकुण्ड स्नान"]);
  assert.equal(assemblePermanentFestivalBatch(input).events, null);
  const missingTithis = dailyPanchang.map(day => day.date === "2031-11-16" ? {...day, tithiIntervals: []} : day);
  const incomplete = auditPermanentFestivalCoverage({...input, dailyPanchang:missingTithis});
  assert.equal(incomplete.counts.expected, 20);
  assert.ok(incomplete.unresolved.some(row => row.contentKey === "भाई दूज"));
  assert.ok(incomplete.unresolved.some(row => row.contentKey === "राधाकुण्ड स्नान"));
  assert.equal(incomplete.counts.selected + incomplete.counts.unresolved, 20);
  assert.equal(assemblePermanentFestivalBatch({...input, dailyPanchang:missingTithis}).events, null);
});


test("eight remaining ordinary Mahalaya tithis join direct permanent calculation in 2026–2031", async () => {
  const {calculateAdditionalMahalayaOccurrences,calculateExtendedPermanentFestivalOccurrences,assembleExtendedPermanentFestivalBatch} =
    await import("../scripts/calculate-bound-festival-occurrences.mjs");
  const {reviewAnnualShraddha} = await import("../scripts/annual-shraddha-evidence.mjs");
  const catalogue = await sharedFestivalCatalogue();
  const originalCatalogue = structuredClone(catalogue);
  const astronomy = seasonalRequire("astronomy-engine");
  const slots = [[15,"प्रतिपदा"],[16,"द्वितीया"],[17,"तृतीया"],[20,"षष्ठी"],[21,"सप्तमी"],[22,"अष्टमी"],[23,"नवमी"],[24,"दशमी"]];
  let selectedTotal = 0;
  for (let year = 2026; year <= 2031; year++) {
    const {dailyPanchang} = await targetFestivalPanchanga(year);
    const input = {year,dailyPanchang,catalogue,astronomy};
    const review = reviewAnnualShraddha({dailyPanchang});
    const extra = calculateAdditionalMahalayaOccurrences(input);
    const old = calculatePermanentFestivalOccurrences(input);
    const combined = calculateExtendedPermanentFestivalOccurrences(input);
    const isPurnimaShraddha = row => row.contentKey === "पूर्णिमा श्राद्ध";
    const isMaghaShraddha = row => row.contentKey === "मघा श्राद्ध";
    const isChaturdashiShraddha = row => row.contentKey === "चतुर्दशी श्राद्ध";
    const isOrdinary = row => !isPurnimaShraddha(row) && !isMaghaShraddha(row) && !isChaturdashiShraddha(row);
    const chaturdashiRule = "dharmasindhu-chaturdashi-shraddha-aparahna";
    const chaturdashiId = year + ":" + chaturdashiRule + ":चतुर्दशी श्राद्ध";
    const chaturdashiDate = year + "-" + ["10-09","09-28","09-17","10-06","09-26","10-14"][year-2026];
    const maghaRule = "magha-shraddha-nakshatra-aparahna";
    const maghaId = year + ":" + maghaRule + ":मघा श्राद्ध";
    const maghaDate = year + "-" + ["10-07","09-27","09-17","10-04","09-25","10-12"][year-2026];
    const purnimaRule = "proshthapadi-purnima-shraddha-aparahna";
    const purnimaId = year + ":" + purnimaRule + ":पूर्णिमा श्राद्ध";
    const purnimaDate = year + "-" + ["09-26","09-15","09-03","09-22","09-11","09-30"][year-2026];
    assert.equal(extra.inventory.records.length,8);
    assert.equal(combined.inventory.records.length,31);
    assert.equal(new Set(combined.inventory.records.map(r=>r.occurrenceId)).size,31);
    for (const field of ["inventory","automatic"]) {
      const records = combined[field].records;
      assert.deepEqual(records.filter(isOrdinary),[...old[field].records,...extra[field].records]);
      assert.deepEqual(records.filter(isPurnimaShraddha).map(row=>row.occurrenceId),[purnimaId]);
      assert.deepEqual(records.filter(isMaghaShraddha).map(row=>row.occurrenceId),[maghaId]);
      assert.deepEqual(records.filter(isChaturdashiShraddha).map(row=>row.occurrenceId),[chaturdashiId]);
    }
    assert.deepEqual(combined.ruleBindings.filter(isOrdinary),[...old.ruleBindings,...extra.ruleBindings]);
    assert.deepEqual(combined.ruleBindings.filter(isPurnimaShraddha).map(row=>[row.ruleId,row.ruleVersion]),[[purnimaRule,"1"]]);
    assert.deepEqual(combined.ruleBindings.filter(isMaghaShraddha).map(row=>[row.ruleId,row.ruleVersion]),[[maghaRule,"1"]]);
    assert.equal(combined.automatic.records.find(isMaghaShraddha).selectedDate,maghaDate);
    assert.equal(combined.automatic.records.find(isMaghaShraddha).hinduTithi,"आश्विन कृष्ण मघा नक्षत्र");
    assert.deepEqual(combined.ruleBindings.filter(isChaturdashiShraddha).map(row=>[row.ruleId,row.ruleVersion]),[[chaturdashiRule,"2"]]);
    assert.equal(combined.automatic.records.find(isChaturdashiShraddha).selectedDate,chaturdashiDate);
    assert.equal(combined.automatic.records.find(isChaturdashiShraddha).calculationStatus,chaturdashiDate?"selected":"unresolved");
    assert.equal(review.tithis.find(r=>r.index===28&&r.mahalayaPakshaMember)?.selectedDate,null);
    const purnima = combined.automatic.records.find(isPurnimaShraddha);
    assert.equal(purnima.calculationStatus,"selected");
    assert.equal(purnima.selectedDate,purnimaDate);
    assert.equal(purnima.hinduTithi,"भाद्रपद शुक्ल पूर्णिमा");
    for (const [index,tithi] of slots) {
      const key=tithi+" श्राद्ध";
      const row=extra.automatic.records.find(r=>r.contentKey===key);
      const cycles=review.tithis.filter(c=>c.index===index&&c.monthKind!=="adhika"&&
        (!review.bharani.completeRegularPaksha||c.mahalayaPakshaMember===true));
      if(review.bharani.completeRegularPaksha)assert.equal(cycles.length,1,year+" "+key);
      if(year===2026&&index===15)assert.equal(cycles[0]?.selectedDate,"2026-09-27");
      const date=cycles.length===1&&cycles[0].monthKind==="regular"?cycles[0].selectedDate:null;
      assert.ok(row,key);
      assert.equal(row.selectedDate,date||undefined,year+" "+key);
      assert.equal(row.calculationStatus,date?"selected":"unresolved");
      assert.equal(row.ruleId,"dharmasindhu-mahalaya-darsha-aparahna");
      if (date) {
        selectedTotal++;
        assert.equal(row.hinduTithi,"आश्विन कृष्ण "+tithi);
      }
    }
    assert.deepEqual(catalogue,originalCatalogue);
    assert.ok(!extra.ruleBindings.some(r=>/पूर्णिमा|चतुर्दशी|अमावस्या/.test(r.contentKey)));
    const batch=assembleExtendedPermanentFestivalBatch(input);
    if(combined.automatic.records.every(r=>r.calculationStatus==="selected")) {
      assert.equal(batch.events?.length,31);
      assert.deepEqual(batch.events.filter(row=>row.title==="पूर्णिमा श्राद्ध").map(row=>row.date),[purnimaDate]);
      assert.deepEqual(batch.events.filter(row=>row.title==="मघा श्राद्ध").map(row=>row.date),[maghaDate]);
      assert.deepEqual(batch.events.filter(row=>row.title==="चतुर्दशी श्राद्ध").map(row=>row.date),[chaturdashiDate]);
    } else assert.equal(batch.events,null);
    assert.equal(getHybridFestivalMonth(batch,year,9),null);
    console.log("EXTENDED_PERMANENT_MAHALAYA="+JSON.stringify({year,expected:28,selected:combined.automatic.records.filter(r=>isOrdinary(r)&&r.calculationStatus==="selected").length}));
  }
  assert.ok(selectedTotal>0);
  const year=2031;
  const {dailyPanchang}=await targetFestivalPanchanga(year);
  assert.throws(()=>calculateAdditionalMahalayaOccurrences({year,dailyPanchang:dailyPanchang.slice(1),catalogue}),/consecutive/);
  const changed={...catalogue,templates:[...catalogue.templates,{key:"प्रतिपदा श्राद्ध",title:"changed",description:"invalid"}]};
  assert.throws(()=>calculateAdditionalMahalayaOccurrences({year,dailyPanchang,catalogue:changed}),/प्रतिपदा श्राद्ध/);
});


test("direct Manvadi batch preserves independent ritual dates, display and year boundaries",async()=>{
  const {calculateDirectManvadiBatch}=await import("../scripts/calculate-direct-manvadi-batch.mjs");
  const {buildAnnualManvadiInventory}=await import("../scripts/generate-annual-festival-review.mjs");
  const {buildManvadiCardPreview}=await import("../scripts/manvadi-card-preview.mjs");
  const catalogue=await sharedFestivalCatalogue();
  const years=new Map();
  for(let year=2026;year<=2031;year++)years.set(year,await targetFestivalPanchanga(year));
  for(const [year,annual] of years){
    const input={annual,previous:years.get(year-1),next:years.get(year+1),catalogue};
    const result=calculateDirectManvadiBatch(input);
    assert.equal(result.ruleBindings.length,14);
    assert.equal(result.publishable,false);
    assert.equal(result.completeYear,false);
    assert.equal(getHybridFestivalMonth(result,year,10),null);
    const selected=result.automatic.records.filter(r=>r.calculationStatus==="selected");
    const preview=buildManvadiCardPreview({year,catalogue,inventory:buildAnnualManvadiInventory(annual.dailyPanchang)});
    const compare=rows=>rows.map(r=>r.contentKey+"::"+r.date).sort();
    assert.deepEqual(compare(selected),compare(preview.cards.map(c=>({contentKey:c.contentKey,date:c.event.date}))),String(year));
    assert.equal(new Set(result.inventory.records.map(r=>r.occurrenceId)).size,result.inventory.records.length);
    if(year===2026||year===2031){
      assert.equal(result.status,"incomplete");
      assert.equal(result.events,null);
      assert.ok(result.issues.some(x=>x.reason==="missing-adjacent-context"));
    }else{
      assert.equal(result.status,"calculated",JSON.stringify(result.issues));
      assert.equal(result.events.length,preview.cards.length);
      for(const card of preview.cards){
        const event=result.events.find(e=>e.date===card.event.date&&e.manvadiSlot===card.contentKey);
        for(const key of ["title","description","hinduTithi","manvadiMonthKind","articleUrl","muhurtaRule"]){
          if(card.event[key]!==undefined)assert.deepEqual(event?.[key],card.event[key],key+" "+year);
        }
      }
    }
    if(year===2028)assert.deepEqual(selected.filter(r=>r.contentKey==="धर्मसावर्णि मन्वादि तिथि").map(r=>r.date).sort(),["2028-01-08","2028-12-27"]);
    if(year===2031)assert.equal(selected.length,15);
    console.log("DIRECT_MANVADI_BATCH="+JSON.stringify({year,status:result.status,selected:selected.length,issues:result.issues.length}));
  }
  const annual=years.get(2030),previous=years.get(2029),next=years.get(2031);
  const broken=calculateDirectManvadiBatch({annual:{...annual,dailyPanchang:annual.dailyPanchang.filter(d=>d.date!=="2030-10-05")},previous,next,catalogue});
  assert.equal(broken.events,null);
  assert.ok(broken.issues.some(x=>x.date==="2030-10-05"&&x.reason==="missing-target-day"));
  const wrong=calculateDirectManvadiBatch({annual,previous,next:{...next,location:{...next.location,elevation:next.location.elevation+1}},catalogue});
  assert.equal(wrong.events,null);
  assert.ok(wrong.issues.some(x=>x.side==="next"&&x.reason==="incompatible-adjacent-context"));
});

test("annual scanner tail recovery needs independent sunrise evidence, not a generic gap tolerance",async()=>{
  const {recoverAnnualSunriseTithiTail,buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
  const {completeDay}=await import("../festival-tithi-partitions.mjs");
  const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
  for(const [year,date,gap] of [[2026,"2026-05-25",29746],[2028,"2028-12-03",31422]]){
    const annual=await targetFestivalPanchanga(year);
    const i=annual.dailyPanchang.findIndex(d=>d.date===date);
    const [day,next]=annual.dailyPanchang.slice(i,i+2);
    const original=structuredClone([day,next]);
    const rows=recoverAnnualSunriseTithiTail(day,next),tail=rows.at(-1);
    assert.equal(rows.length,day.tithiIntervals.length+1);
    assert.equal(Date.parse(tail.endTime)-Date.parse(tail.startTime),gap);
    assert.equal(tail.recovery,"corroborated-next-sunrise-scanner-tail");
    assert.equal(tail.endTime,next.sunrise);
    const [a,b]=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts([day,next]));
    assert.equal(completeDay(a,b),true);
    assert.deepEqual([day,next],original);
    for(const bad of [
      {...next,sunriseTithi:null},
      {...next,sunriseTithi:{...next.sunriseTithi,tithi:"पूर्णिमा",paksha:"शुक्ल पक्ष"}},
      {...next,sunriseTithi:{...next.sunriseTithi,tithiStartTime:new Date(Date.parse(tail.startTime)-1000).toISOString()}},
      {...next,date:"2099-01-01"},
      {...next,tithiIntervals:[]}
    ])assert.equal(recoverAnnualSunriseTithiTail(day,bad).length,day.tithiIntervals.length);
    const broken={...day,tithiIntervals:day.tithiIntervals.map((r,j)=>j===day.tithiIntervals.length-1?{...r,endTime:new Date(Date.parse(next.sunrise)-120000).toISOString()}:r)};
    assert.equal(recoverAnnualSunriseTithiTail(broken,next).length,day.tithiIntervals.length);
    console.log("ANNUAL_SCANNER_TAIL_RECOVERED="+JSON.stringify({date,gap,index:tail.index}));
  }
});


test("direct recurring Ashtami and Skanda inventory preserves all physical cycles and existing selections",async()=>{
  const {calculateDirectMonthlyVrataBatch}=await import("../scripts/calculate-direct-monthly-vrata-batch.mjs");
  const {reviewAnnualMonthlyDurgashtami}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
  const {reviewAnnualMonthlySkanda}=await import("../scripts/annual-monthly-skanda-evidence.mjs");
  const catalogue=await sharedFestivalCatalogue();
  const original=structuredClone(catalogue),years=new Map();
  for(let year=2026;year<=2031;year++)years.set(year,await targetFestivalPanchanga(year));
  for(const [year,annual] of years){
    const result=calculateDirectMonthlyVrataBatch({annual,previous:years.get(year-1),next:years.get(year+1),catalogue});
    assert.equal(result.publishable,false);
    assert.equal(result.completeYear,false);
    assert.equal(getHybridFestivalMonth(result,year,8),null);
    assert.equal(result.ruleBindings.length,4);
    assert.equal(result.inventory.records.length,result.automatic.records.length);
    assert.equal(new Set(result.inventory.records.map(r=>r.occurrenceId)).size,result.inventory.records.length);
    for(const [id,review] of [["monthly-durgashtami-shukla-para-review",reviewAnnualMonthlyDurgashtami],
      ["monthly-skanda-panchami-shashthi-review",reviewAnnualMonthlySkanda]]){
      const rows=result.automatic.records.filter(r=>r.ruleId===id);
      const selected=rows.filter(r=>r.calculationStatus==="selected");
      assert.ok(rows.length>=11&&rows.length<=14,year+" "+id);
      assert.equal(new Set(selected.map(r=>r.date)).size,selected.length);
      for(const c of review(annual).filter(c=>c.selectedDate&&!c.firstEvidenceDate.startsWith(year+"-01-0")&&
         c.firstEvidenceDate<year+"-12-27")){
        const record=selected.find(r=>r.date===c.selectedDate);
        assert.ok(record,year+" "+id+" "+c.selectedDate);
        assert.equal(record.contentKey.startsWith("अधिक "),c.monthKind==="adhika");
        assert.ok(record.calculationEvidence);
      }
      if(year===2030&&id.includes("skanda"))
        assert.deepEqual(selected.filter(r=>r.hinduTithi.startsWith("पौष ")).map(r=>r.date),["2030-01-09","2030-12-29"]);
      if(year===2031&&id.includes("skanda"))
        assert.deepEqual(selected.filter(r=>r.hinduTithi.includes("भाद्रपद ")).map(r=>r.date),["2031-08-23","2031-09-22"]);
      console.log("DIRECT_MONTHLY_VRATA="+JSON.stringify({year,id,expected:rows.length,selected:selected.length,held:rows.length-selected.length}));
    }
    if(result.issues.length)assert.equal(result.events,null);
    else assert.equal(result.events.length,result.inventory.records.length);
    if(year===2026||year===2031)assert.ok(result.issues.some(r=>r.reason==="adjacent-year-data-unavailable"));
  }
  assert.deepEqual(catalogue,original);
  const annual=years.get(2030),previous=years.get(2029),next=years.get(2031);
  const excluded={...catalogue,templates:catalogue.templates.map(t=>t.key==="मासिक स्कन्द षष्ठी"?{...t,tradition:"ISKCON"}:t)};
  assert.throws(()=>calculateDirectMonthlyVrataBatch({annual,previous,next,catalogue:excluded}),/मासिक स्कन्द षष्ठी/);
  const bad=calculateDirectMonthlyVrataBatch({annual,previous,next:{...next,location:{...next.location,elevation:next.location.elevation+1}},catalogue});
  assert.ok(bad.issues.some(r=>r.side==="next"&&r.reason==="incompatible-observer-or-calculation-provenance"));
  assert.equal(bad.events,null);
  assert.throws(()=>calculateDirectMonthlyVrataBatch({annual:{...annual,dailyPanchang:annual.dailyPanchang.slice(1)},previous,next,catalogue}),/consecutive/);
});


test("direct Pradosha and ordinary Shivaratri preserve selected dates and physical cycle ownership",async()=>{
  const {calculateDirectPradoshaShivaratriBatch}=await import("../scripts/calculate-direct-pradosha-shivaratri.mjs");
  const {buildRecurringFestivalReview}=await import("../scripts/generate-annual-festival-review.mjs");
  const catalogue=await sharedFestivalCatalogue(),years=new Map();
  for(let year=2026;year<=2031;year++)years.set(year,await targetFestivalPanchanga(year));
  const original=structuredClone(catalogue);
  for(const [year,annual] of years){
    const previous=years.get(year-1),next=years.get(year+1);
    const result=calculateDirectPradoshaShivaratriBatch({annual,previous,next,catalogue});
    const reference=buildRecurringFestivalReview({annual,year,adjacentYears:{previous,next}});
    assert.equal(result.publishable,false);
    assert.equal(result.completeYear,false);
    assert.equal(getHybridFestivalMonth(result,year,1),null);
    assert.equal(result.inventory.records.length,result.automatic.records.length);
    assert.equal(new Set(result.inventory.records.map(r=>r.occurrenceId)).size,result.inventory.records.length);
    assert.ok(!result.issues.some(r=>r.reason==="physical-cycle-inventory-mismatch"),JSON.stringify(result.issues));
    for(const id of ["pradosh-trayodashi","masik-shivaratri-nishita"]){
      const actual=result.automatic.records.filter(r=>r.ruleId===id&&r.calculationStatus==="selected");
      const expected=reference.series.filter(s=>s.ruleId===id).flatMap(s=>s.occurrences).map(c=>c.selectedDate).filter(Boolean).sort();
      assert.deepEqual(actual.map(r=>r.date).sort(),expected,year+" "+id);
      for(const row of actual){
        assert.ok(row.calculationEvidence);
        if(id==="pradosh-trayodashi")assert.equal(row.contentKey,["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"][new Date(row.date+"T12:00:00Z").getUTCDay()]+" प्रदोष व्रत");
        else assert.equal(row.contentKey,"मासिक शिवरात्रि");
      }
      console.log("DIRECT_PRADOSHA_SHIVA="+JSON.stringify({year,id,selected:actual.length,held:result.automatic.records.filter(r=>r.ruleId===id&&r.calculationStatus==="unresolved").length}));
    }
    assert.deepEqual(result.excludedMaha.map(c=>c.firstEvidenceDate),reference.series.filter(s=>s.ruleId==="mahashivaratri-nishita").flatMap(s=>s.occurrences).map(c=>c.firstEvidenceDate));
    if(result.issues.length)assert.equal(result.events,null);
    else assert.equal(result.events.length,result.inventory.records.length);
  }
  assert.deepEqual(catalogue,original);
  const annual=years.get(2030),previous=years.get(2029),next=years.get(2031);
  const bad=calculateDirectPradoshaShivaratriBatch({annual,previous,next:{...next,location:{...next.location,elevation:next.location.elevation+1}},catalogue});
  assert.ok(bad.issues.some(r=>r.side==="next"));
  assert.equal(bad.events,null);
});


test("direct named recurring fasts retain month identity, scope and existing source decisions",async()=>{
 const {calculateDirectNamedVrataBatch}=await import("../scripts/calculate-direct-named-vrata-batch.mjs");
 const {namedRecurringContentKey}=await import("../scripts/named-recurring-content.mjs");
 const {buildRecurringFestivalReview}=await import("../scripts/generate-annual-festival-review.mjs");
 assert.equal(namedRecurringContentKey(10,"भाद्रपद","adhika"),"पद्मिनी एकादशी");
 assert.equal(namedRecurringContentKey(25,"भाद्रपद","adhika"),"परमा एकादशी");
 assert.equal(namedRecurringContentKey(18,"भाद्रपद","adhika"),"विभुवन संकष्टी चतुर्थी");
 assert.equal(namedRecurringContentKey(18,"वैशाख","regular"),"विकट संकष्टी चतुर्थी");
 assert.equal(namedRecurringContentKey(18,"unknown","regular"),null);
 const catalogue=await sharedFestivalCatalogue(),original=structuredClone(catalogue),years=new Map();
 for(let year=2026;year<=2031;year++)years.set(year,await targetFestivalPanchanga(year));
 for(const [year,annual] of years){
  const previous=years.get(year-1),next=years.get(year+1);
  const batch=calculateDirectNamedVrataBatch({annual,previous,next,catalogue});
  const reference=buildRecurringFestivalReview({annual,year,adjacentYears:{previous,next}});
  assert.equal(batch.publishable,false);assert.equal(batch.completeYear,false);
  assert.equal(getHybridFestivalMonth(batch,year,1),null);
  assert.equal(batch.inventory.records.length,batch.automatic.records.length);
  assert.ok(!batch.issues.some(r=>r.reason==="physical-cycle-inventory-mismatch"),JSON.stringify(batch.issues));
  assert.equal(new Set(batch.inventory.records.map(r=>r.occurrenceId)).size,batch.inventory.records.length);
  assert.equal(batch.reservedVikata.length,1);
  assert.ok(!batch.automatic.records.some(r=>r.contentKey==="विकट संकष्टी चतुर्थी"));
  for(const r of batch.automatic.records.filter(r=>r.calculationStatus==="selected")){
   const index=Number(r.occurrenceId.split("::")[1]),first=r.occurrenceId.split("::")[2];
   const c=reference.series.find(s=>s.ruleId===r.ruleId&&s.targetTithiIndex===index).occurrences.find(c=>c.firstEvidenceDate===first);
   const ev=JSON.parse(r.calculationEvidence);
   if(ev.parana){
    const choice=c.trisprishaAlternatives?.[0]?.alternatives.find(a=>a.tradition==="smarta-householder");
    assert.equal(r.date,choice?.selectedDate);
    assert.equal(ev.parana.fastDate,r.date);
    assert.equal(ev.parana.tradition,"smarta-householder");
    assert.equal(ev.parana.publishable,false);
    assert.ok(Date.parse(ev.parana.window.start)<Date.parse(ev.parana.window.end));
    assert.ok(Date.parse(ev.parana.window.start)>=Date.parse(ev.parana.hariVasaraEnd));
    assert.equal(ev.parana.alternate.dwadashiEndedBeforeSunrise,true);
   }else{
    assert.equal(r.date,c.selectedDate);
    assert.equal(c.paranaRequiresReview===true,false);
   }
   assert.equal(r.contentKey,namedRecurringContentKey(index,ev.month,ev.monthKind));
  }
  if(batch.issues.length)assert.equal(batch.events,null);
  else assert.equal(batch.events.length,batch.inventory.records.length);
  console.log("DIRECT_NAMED_VRATA="+JSON.stringify({year,expected:batch.inventory.records.length,selected:batch.automatic.records.filter(r=>r.calculationStatus==="selected").length,unidentified:batch.unidentified.length,reservedVikata:batch.reservedVikata.length,issues:batch.issues}));
 }
 assert.deepEqual(catalogue,original);
});

test("named recurring content rejects excluded exact cards and reports invalid shared sources before fallback",async()=>{
 const {calculateDirectNamedVrataBatch}=await import("../scripts/calculate-direct-named-vrata-batch.mjs");
 const catalogue=await sharedFestivalCatalogue(),annual=await targetFestivalPanchanga(2030);
 const run=templates=>calculateDirectNamedVrataBatch({annual,catalogue:{...catalogue,templates}});
 for(const key of ["जया एकादशी","एकदन्त संकष्टी चतुर्थी"]){
  const excluded=catalogue.templates.map(t=>t.key===key?{...t,tradition:"ISKCON"}:t);
  assert.throws(()=>run(excluded),{message:"Invalid named recurring content: "+key});
 }
 const explicit="देवशयनी एकादशी";
 const noExact=catalogue.templates.filter(t=>t.key!==explicit);
 assert.throws(()=>run([...noExact,{key:explicit,title:explicit,description:"साझा विवरण",tradition:"ISKCON"}]),
  {message:"Invalid named recurring content: "+explicit});
 const noGeneric=noExact.filter(t=>t.key!=="जया एकादशी");
 assert.throws(()=>run(noGeneric),{message:"Missing named recurring content: "+explicit+" (shared source unavailable: जया एकादशी)"});
});

test("Magha Shraddha requires complete independent nakshatra coverage during the regular fortnight",async()=>{
  const {reviewAnnualShraddha}=await import("../scripts/annual-shraddha-evidence.mjs");
  const {dailyPanchang}=await targetFestivalPanchanga(2027);
  const good=reviewAnnualShraddha({dailyPanchang});
  assert.equal(good.magha.selectedDate,"2027-09-27");
  for (const date of ["2027-09-27","2027-09-25"]){
    const evidence=reviewAnnualShraddha({dailyPanchang:dailyPanchang.map(d=>d.date===date?
      {...d,nakshatraIntervals:[]}:d)});
    assert.equal(evidence.magha.selectedDate,null);
    assert.equal(evidence.magha.reason,"incomplete-nakshatra-coverage");
  }
});

test("annual scanner restores a short successor at sunrise when two roots agree within 500 ms",async()=>{
  const {recoverAnnualSunriseTithiTail,buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
  const {completeDay}=await import("../festival-tithi-partitions.mjs");
  const day={date:"2050-03-01",sunrise:"2050-03-01T01:22:10.426Z",sunset:"2050-03-01T13:02:00.000Z",
    tithiIntervals:[{tithi:"नवमी",paksha:"शुक्ल पक्ष",startTime:"2050-03-01T01:22:10.426Z",endTime:"2050-03-02T01:21:10.439Z"}]};
  const next={date:"2050-03-02",sunrise:"2050-03-02T01:21:14.251Z",
    sunriseTithi:{tithi:"दशमी",paksha:"शुक्ल पक्ष",tithiStartTime:"2050-03-02T01:21:10.570Z",tithiEndTime:"2050-03-03T03:17:42.543Z"},
    tithiIntervals:[{tithi:"दशमी",paksha:"शुक्ल पक्ष",startTime:"2050-03-02T01:21:14.251Z",endTime:"2050-03-03T01:20:17.447Z"}]};
  const immutable=structuredClone([day,next]);
  const [from,to]=buildFestivalRuleContexts([day,next]);
  assert.equal(completeDay(from,to),true);
  assert.deepEqual([day,next],immutable);
  assert.equal(from.tithis[1].startTime,day.tithiIntervals[0].endTime);
  for(const tithiStartTime of ["2050-03-02T01:21:09.938Z","2050-03-02T01:21:10.940Z"]){
    assert.equal(recoverAnnualSunriseTithiTail(day,{...next,sunriseTithi:{...next.sunriseTithi,tithiStartTime}}).length,1);
  }
});
