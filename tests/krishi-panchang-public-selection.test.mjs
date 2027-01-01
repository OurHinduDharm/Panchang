import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {krishiCategories} from "../krishi-panchang-categories.mjs";
import {folkProfiles} from "../krishi-lokmat.mjs";
import {karanaName,tithiName} from "../krishi-panchang-labels.mjs";
import {evaluateAgricultureSource} from "../agriculture-source-profiles.mjs";
const html=readFileSync(new URL("../krishi-panchang.html",import.meta.url),"utf8");
const bloggerSnippet=readFileSync(new URL("../docs/krishi-panchang-blogger-snippet.html",import.meta.url),"utf8");
const selector=html.match(/<select id="activity">([\s\S]*?)<\/select>/)?.[1]??"";
const page=readFileSync(new URL("../krishi-panchang-page.mjs",import.meta.url),"utf8");

test("public date search and standalone folk sayings are separate",()=>{
 assert.match(selector,/^<option value="all" selected>सभी कृषि मुहूर्त<\/option>/);
 assert.match(html,/<option value="day" selected>चयनित दिन<\/option>/);
 assert.match(page,/renderFolkSaying\(\);[\s\S]*\$\("form"\)\.requestSubmit\(\);\s*$/);
 for(const id of ["seedSowing","ploughing","transplanting","treePlanting","harvest","mushtiGathering","threshing","storage"])assert.match(selector,new RegExp('value="'+id+'"'));
 for(const id of ["agni-hindi-seed","agni-hindi-plough","mcHarvest","kpHarvest","kpMushti","kpStorage","folkArdra","folkBhado","folkAkshaya","folkChitraAdra","folkKanyaMeena"])assert.doesNotMatch(selector,new RegExp('value="'+id+'"'));
 assert.doesNotMatch(html,/id="search-kind"|id="folk-activity"/);
 assert.match(html,/id="krishi-lokmat"/);
 assert.match(html,/id="folk-prev"/);
 assert.match(html,/id="folk-next"/);
 assert.match(html,/प्रत्येक कहावत के लिए अगला और पिछला वास्तविक संयोग अलग-अलग खोजें/);
 assert.match(html,/id="folk-card"/);
 assert.match(html,/id="folk-position"/);
 assert.match(html,/id="folk-find-next"/);
 assert.match(html,/id="folk-find-prev"/);
 assert.match(html,/अगला \/ पिछला संयोग/);
 assert.match(html,/लोकमत में बताए गए पंचांग-संयोग हर वर्ष नहीं बनते/);
 assert.match(html,/कृषि कहावतें और क्षेत्रीय लोकमत/);
});

test("each public category contains only complete available source profiles",()=>{
 for(const category of Object.values(krishiCategories)){
  assert.ok(category.sources.length>0);
  assert.ok(category.sources.every(x=>x.status==="available"));
  assert.ok(category.sources.every(x=>!x.reason));
 }
});

test("mushti gathering exposes only its explicit prohibition filter",()=>{
 const entry=krishiCategories.mushtiGathering.sources[0];
 assert.equal(entry.id,"kpMushti");
 assert.equal(entry.kind,"prohibition");
 assert.match(entry.verse,/मुष्टिसंग्रहणं त्यजेत्/);
 assert.match(entry.meaning,/विष्टि \(भद्रा\) करण/);
});

test("harvest shows two independent source profiles",()=>{
 const ids=krishiCategories.harvest.sources.map(x=>x.id);
 assert.deepEqual(ids,["mcHarvest","kpHarvest"]);
 assert.notEqual(krishiCategories.harvest.sources[0].reference,krishiCategories.harvest.sources[1].reference);
});

test("all folk selector entries render a text, meaning and calculable basis",()=>{
 assert.deepEqual(Object.keys(folkProfiles),["folkChitraAdra","folkKanyaMeena","folkBhado","folkAkshaya"]);
 for(const profile of Object.values(folkProfiles)){
  assert.ok(profile.originalText);
  assert.ok(profile.meaning);
  assert.ok(profile.fields.length);
  assert.ok(profile.panchangBasis.type);
 }
});

test("page includes the separate Parashara source note, glossary and FAQ without research placeholders",()=>{
 assert.match(html,/id="krishi-lokmat"/);
 assert.match(html,/id="krishi-parashara"/);
 assert.match(html,/id="krishi-shabdavali"/);
 assert.match(html,/id="krishi-prashnottar"/);
 assert.match(html,/मुष्टिग्रहण/);
 assert.doesNotMatch(html,/शोधाधीन|परीक्षणाधीन/);
 assert.match(html,/कृषि-मुहूर्त के साथ ऋतु, वर्षा, सिंचाई, मिट्टी, तापमान और फसल की अवस्था/);
 assert.doesNotMatch(html,/अन्य सामान्य मुहूर्त-दोषों, व्यक्तिगत ताराबल\/चन्द्रबल/);
 assert.match(bloggerSnippet,/खेती के प्रत्येक चरण का अपना महत्व/);
 assert.match(bloggerSnippet,/शास्त्रीय विधान और लोकपरम्परा/);
 assert.equal(folkProfiles.folkAkshaya.originalText,"अखै तीज तिथि के दिना, गुरु होवे संजूत। तो भाखैं यों भड्डरी, उपजै नाज बहूत।।");
 assert.doesNotMatch(html,/खोज का प्रकार.*लोकमत|लोकमत.*समयावधि/);
 assert.match(bloggerSnippet,/परम्परागत ज्ञान और आज की खेती/);
 assert.match(bloggerSnippet,/OurHinduDharm कृषि पंचांग की विशेषताएँ/);
 assert.match(bloggerSnippet,/स्थानीय मौसम, वर्षा, सिंचाई की उपलब्धता, मिट्टी की दशा/);
 assert.doesNotMatch(bloggerSnippet,/कृषि-कहावतें कहाँ और कैसे पढ़ें|कृषि पंचांग में किन कार्यों के मुहूर्त देख सकते हैं|कृषि-मुहूर्त और खेती का व्यावहारिक अनुभव/);
});

test("all 60 karana half-tithi labels follow the traditional sequence",()=>{
 const movable=["बव","बालव","कौलव","तैतिल","गर","वणिज","विष्टि (भद्रा)"];
 const fixed=["शकुनि","चतुष्पद","नाग","किंस्तुघ्न"];
 for(let i=0;i<56;i++)assert.equal(karanaName(i),movable[i%7],`karana half ${i}`);
 for(let i=56;i<60;i++)assert.equal(karanaName(i),fixed[i-56],`karana half ${i}`);
 assert.equal(karanaName(6),"विष्टि (भद्रा)");
 assert.equal(karanaName(55),"विष्टि (भद्रा)");
 assert.equal(karanaName(56),"शकुनि");
 assert.equal(karanaName(59),"किंस्तुघ्न");
 assert.throws(()=>karanaName(-1),RangeError);
 assert.throws(()=>karanaName(60),RangeError);
});

test("Muhurtachintamani storage profile follows the 1945 Piyushadhara count",()=>{
 const good=[],excluded=[];
 for(let nakshatra=0;nakshatra<27;nakshatra++){
  const v=evaluateAgricultureSource("mcStorage",{nakshatra,weekday:1,lagna:2});
  if(v.prohibited.includes("nakshatra"))excluded.push(nakshatra);
  else if(!v.notPrescribed.includes("nakshatra"))good.push(nakshatra);
 }
 assert.equal(excluded.length,10);
 assert.equal(good.length,17);
 assert.match(krishiCategories.storage.sources[0].scope,/‘षोडशसु’ \(16\).*‘सप्तदशसु’ \(17\)/);
 assert.match(krishiCategories.storage.sources[0].reference,/पृ\. 75/);
 assert.match(krishiCategories.storage.sources[0].scope,/धान्यवृद्धि \(उधार देने\).*शामिल नहीं/);
});


test("agriculture muhurta has no manual calculate button and recalculates when filters change",()=>{
 assert.doesNotMatch(html,/<button id="run"[^>]*>/);
 assert.doesNotMatch(page,/\$\("run"\)/);
 assert.match(page,/\$\("mode"\)\.addEventListener\("change",\(\)=>\{updateMode\(\);\$\("form"\)\.requestSubmit\(\)\}\)/);
 assert.match(page,/\$\("date"\)\.addEventListener\("input",\(\)=>\$\("form"\)\.requestSubmit\(\)\)/);
 assert.match(page,/for\(const id of \["from","to"\]\)\$\(id\)\.addEventListener\("change",\(\)=>\$\("form"\)\.requestSubmit\(\)\)/);
});
 
test("agriculture muhurta recalculates immediately when the activity is selected",()=>{
 assert.match(page,/\$\("activity"\)\.addEventListener\("change",\(\)=>\{updateModeAvailability\(\);\$\("form"\)\.requestSubmit\(\)\}\)/);
});

test("folk occurrence search retries valid dates and keeps internal calculation diagnostics out of public status",()=>{
 assert.match(page,/for\(const hour of \[12,6,18\]\)/);
 assert.match(page,/Panchang\.getPanchangam\(anchor,observer/);
 assert.match(page,/\+selected\.name/);
 assert.doesNotMatch(page,/गणना-अपूर्ण दिनों के कारण/);
 assert.match(page,/कुछ तिथियों की गणना न मिलने से निकटतम होने की पुष्टि नहीं/);
});

test("prohibited periods receive a restrained red visual treatment",()=>{
 assert.ok(html.includes("details.prohibition-disclosure{margin:8px 0;padding:8px 10px;background:#fff5f3"));
 assert.ok(html.includes("details.prohibition-disclosure>summary{color:#a12518}"));
 assert.equal(page.split('d.classList.add("prohibition-disclosure")').length-1,2);
});

test("Chitra wheat and Ardra paddy folk search returns up to six distinct occurrences",()=>{
 assert.match(page,/panchangBasis\.type==="nakshatra-crop-pairs"\?6:1/);
 assert.match(page,/found\.length<targetCount/);
 assert.match(page,/for\(const match of found\)\$\("folk-occurrence"\)\.append\(folkResultRow\(match\.window,match\.date,profile\)\)/);
});

test("folk sayings are ordered with Chitra-Ardra first and rare conjunctions last",()=>{
 const keys=[...readFileSync(new URL("../krishi-lokmat.mjs",import.meta.url),"utf8").matchAll(/^  (folk[A-Za-z]+):Object\.freeze\(/gm)].map(m=>m[1]);
 assert.deepEqual(keys,["folkChitraAdra","folkKanyaMeena","folkBhado","folkAkshaya"]);
});

test("tithi labels distinguish Shukla, Krishna and Amavasya in all public results",()=>{
 assert.equal(tithiName(0),"शुक्ल प्रतिपदा");
 assert.equal(tithiName(14),"शुक्ल पूर्णिमा");
 assert.equal(tithiName(15),"कृष्ण प्रतिपदा");
 assert.equal(tithiName(28),"कृष्ण चतुर्दशी");
 assert.equal(tithiName(29),"कृष्ण अमावस्या");
 assert.throws(()=>tithiName(-1),RangeError);
 assert.throws(()=>tithiName(30),RangeError);
 assert.match(page,/if\(w\.tithi!=null\)info\.push\(tithiName\(w\.tithi\)\)/);
 assert.match(page,/if\(w\.tithi!=null\)detail\.push\(tithiName\(w\.tithi\)\)/);
});
