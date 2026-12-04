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
 assert.equal(getHybridFestivalMonth(result,2031,2).events.length,1);
 assert.equal(input.automatic.records[0].reviewStatus,undefined);
 assert.equal(input.inventory.status,undefined);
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

test("direct Manvadi inventory enumerates actual 2030 and 2031 cycles without copying historical cards",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {enumerateManvadiOccurrences}=await import("../scripts/direct-manvadi-occurrence-inventory.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const catalogue=await read("festival-content-master.json");
 for(const [year,count,daksha] of [[2030,14,"2030-10-05"],[2031,15,"2031-10-24"]]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const result=enumerateManvadiOccurrences({year,dailyPanchang:annual.dailyPanchang,catalogue});
  assert.equal(result.publishable,false);
  assert.equal(result.status,"incomplete");
  assert.ok(result.issues.some(x=>x.reason==="missing-adjacent-context"));
  assert.equal(result.automatic.records.length,count);
  assert.equal(result.automatic.records.find(x=>x.contentKey==="दक्षसावर्णि मन्वादि तिथि").date,daksha);
  assert.equal(result.ruleBindings.length,14);
  assert.ok(result.automatic.records.every(r=>r.date.startsWith(year+"-")&&r.date===r.selectedDate&&r.calculationEvidence));
  assert.equal(result.evidence.filter(x=>x.monthKind==="adhika").length,year===2031?1:0);
  const broken=enumerateManvadiOccurrences({year,catalogue,dailyPanchang:annual.dailyPanchang.filter(d=>d.date!==daksha)});
  assert.ok(broken.issues.some(x=>x.date===daksha&&x.reason==="missing-target-day"));
  assert.equal(broken.publishable,false);
 }
});
