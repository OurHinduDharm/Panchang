import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {publicDeviJayantiCard,publicDeviJayantiCards} from "../festival-public-scope.mjs";
import {approvedCalendarEvents} from "../festival-calendar-export.mjs";
const row=(title,extra={})=>({title,date:"2030-07-15",reviewStatus:"approved",category:"जयंती",description:"द्वादश सिद्धविद्याओं की परंपरा",...extra});
test("unsupported Jayanti identities are held without deleting the originals",()=>{
 for(const title of ["बटुक भैरवी जयंती"]){
  const event=row(title);assert.equal(publicDeviJayantiCard(event),null);assert.equal(event.title,title);
 }
});
test("established separate observances keep dates and lose unsupported group labels",()=>{
 for(const [title,expected] of [["वसंत पंचमी / श्री पंचमी / सरस्वती सिद्धविद्या जयन्ती","वसंत पंचमी / श्री पंचमी / सरस्वती पूजन"],["श्री अपराजिता सिद्धविद्या जयंती","श्री अपराजिता पूजन"],["अन्नपूर्णा सिद्धविद्या जयंती","श्री अन्नपूर्णा जयंती"],["विन्ध्यवासिनी जयंती","श्री विन्ध्यवासिनी जयंती"],["श्री गायत्री जयन्ती","श्री गायत्री जयन्ती"]]){
  const event=row(title,{hinduTithi:"श्रावण शुक्ल पूर्णिमा"}),out=publicDeviJayantiCard(event);
  assert.equal(out.title,expected);assert.equal(out.date,event.date);assert.doesNotMatch(out.description,/सिद्धि?विद्या/);assert.doesNotMatch(out.category,/सिद्धि?विद्या/);
 }
 const independent=row("श्री तारा महाविद्या जयंती",{description:"माँ तारा की पूजा"});assert.equal(publicDeviJayantiCard(independent),independent);
});
test("distinct Jayantis remain separately exportable without group labels",()=>{
 const events=[row("श्री दक्षिणामूर्ति सिद्धविद्या जयंती"),row("पार्वती जयंती"),row("बटुक भैरवी जयंती")];
 const out=publicDeviJayantiCards(events);assert.equal(out.length,2);
 assert.equal(out[0].title,"श्री दक्षिणामूर्ति शिव जयंती");
 assert.equal(out[1].title,"श्री पार्वती जयंती");
 const ics=approvedCalendarEvents({year:2030,month:7,status:"approved",events},2030,7);
 assert.deepEqual(ics.map(e=>e.title),out.map(e=>e.title));
});

test("2026–2030 source cards and shared master contain no unsupported Devi group claims",()=>{
 const retired=/^(?:श्री\s+)?(?:[बव]टुक\s+भैरवी)\s+जय(?:ं|न्)ती$/;
 const group=/सिद्धि?विद्या|siddh[ai]?vidya/i;
 const check=(e)=>{assert.doesNotMatch([e.title,e.description,e.category].join(" "),group,e.title);assert.ok(!e.title.split(/\s*\/\s*/).some(t=>retired.test(t)),e.title);};
 for(let year=2026;year<=2030;year++)for(let month=1;month<=12;month++){
  const data=JSON.parse(readFileSync(new URL("../data/festivals/"+year+"-"+String(month).padStart(2,"0")+".json",import.meta.url),"utf8"));
  data.events.forEach(check);
 }
 const master=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url),"utf8"));
 master.templates.forEach(check);
 for(const title of ["वसंत पंचमी / श्री पंचमी / सरस्वती पूजन","श्री अपराजिता पूजन","श्री अन्नपूर्णा जयंती","श्री विन्ध्यवासिनी जयंती","श्री गायत्री जयन्ती","श्री बाला त्रिपुरसुंदरी जयंती","श्री सिद्धिलक्ष्मी जयंती"])assert.ok(master.templates.some(e=>e.title===title),title);
});

test("Bala and Siddhilakshmi are independent cards, even with old cached wording",()=>{
 for(const [title,expected] of [["श्री बाला सिद्धविद्या जयंती","श्री बाला त्रिपुरसुंदरी जयंती"],["सिद्धिलक्ष्मी जयंती","श्री सिद्धिलक्ष्मी जयंती"]]){
  const event=row(title),out=publicDeviJayantiCard(event);
  assert.equal(out.title,expected);assert.equal(out.date,event.date);assert.doesNotMatch(out.description,/सिद्धि?विद्या/);
  assert.ok(approvedCalendarEvents({year:2030,month:7,status:"approved",events:[event]},2030,7).some(e=>e.title===expected));
 }
});

test("independent Devi and Shiva Jayantis retain their dates; Batuka uses only Dashami",()=>{
 for(const [title,expected] of [["कुब्जिका जयंती","श्री कुब्जिका जयंती"],["श्री चण्डिका सिद्धविद्या जयंती","श्री चण्डिका जयंती"],["पार्वती जयंती","श्री पार्वती जयंती"],["श्री दक्षिणामूर्ति सिद्धविद्या जयंती","श्री दक्षिणामूर्ति शिव जयंती"],["बटुक भैरव जयंती","श्री बटुक भैरव जयंती"]]){
  const e=row(title,{hinduTithi:"ज्येष्ठ शुक्ल दशमी"}),out=publicDeviJayantiCard(e);
  assert.equal(out.title,expected);assert.equal(out.date,e.date);assert.doesNotMatch(out.description,/सिद्धि?विद्या/);
 }
 assert.equal(publicDeviJayantiCard(row("बटुक भैरव जयंती",{hinduTithi:"ज्येष्ठ शुक्ल पूर्णिमा"})),null);
});

test("independent deity descriptions agree across master, public rendering and calculated cache",()=>{
 const titles=["श्री कुब्जिका जयंती","श्री चण्डिका जयंती","श्री पार्वती जयंती","श्री दक्षिणामूर्ति शिव जयंती","श्री बटुक भैरव जयंती","श्री बाला त्रिपुरसुंदरी जयंती","श्री सिद्धिलक्ष्मी जयंती","श्री अन्नपूर्णा जयंती","श्री विन्ध्यवासिनी जयंती","श्री अपराजिता पूजन","श्री गायत्री जयन्ती"];
 const master=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url),"utf8"));
 const copy=new Map();
 for(const title of titles){
  const template=master.templates.find(e=>e.title===title);
  assert.ok(template,title);
  assert.ok(template.description.length>=80,title);
  const input={...row(title),hinduTithi:title.includes("बटुक भैरव")?"ज्येष्ठ शुक्ल दशमी":"श्रावण शुक्ल पूर्णिमा"};
  const output=publicDeviJayantiCard(input);
  assert.equal(output.title,title);
  assert.equal(output.date,input.date);
  assert.equal(output.description,template.description,title);
  copy.set(title,template.description);
 }
 for(let year=2031;year<=2040;year++){
  const data=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
  for(const event of data.events.filter(e=>copy.has(e.title)))
   assert.equal(event.description,copy.get(event.title),year+" "+event.title);
 }
});
