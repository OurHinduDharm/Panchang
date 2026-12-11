import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {publicDeviJayantiCard,publicDeviJayantiCards} from "../festival-public-scope.mjs";
import {approvedCalendarEvents} from "../festival-calendar-export.mjs";
const row=(title,extra={})=>({title,date:"2030-07-15",reviewStatus:"approved",category:"जयंती",description:"द्वादश सिद्धविद्याओं की परंपरा",...extra});
test("unsupported Jayanti identities are held without deleting the originals",()=>{
 for(const title of ["कुब्जिका जयंती","श्री सिद्धिलक्ष्मी जयंती","श्री चण्डिका सिद्धविद्या जयंती","बटुक भैरवी जयंती","श्री दक्षिणामूर्ति सिद्धविद्या जयंती","पार्वती जयंती","श्री बाला सिद्धविद्या जयंती"]){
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
test("mixed historical cards retain independent festivals and calendar export matches",()=>{
 const events=[row("गुरु पूर्णिमा / आषाढ़ पूर्णिमा / दक्षिणामूर्ति जयंती / गौरी व्रत समापन",{category:"पर्व एवं पूर्णिमा"}),row("श्री दक्षिणामूर्ति सिद्धविद्या जयंती"),row("मासिक दुर्गाष्टमी / पार्वती जयंती")];
 const out=publicDeviJayantiCards(events);assert.equal(out.length,2);
 assert.equal(out[0].title,"गुरु पूर्णिमा / आषाढ़ पूर्णिमा / गौरी व्रत समापन");assert.equal(out[1].title,"मासिक दुर्गाष्टमी");
 const ics=approvedCalendarEvents({year:2030,month:7,status:"approved",events},2030,7);assert.ok(ics.some(e=>e.title===out[0].title));assert.ok(ics.every(e=>!/दक्षिणामूर्ति|पार्वती/.test(e.title)));
});

 test("real legacy and annual-cache rows retain the independently named observance",()=>{
 for(const [file,oldTitle,newTitle] of [
 ["2026-01","वसंत पंचमी / श्री पंचमी / सरस्वती सिद्धविद्या जयन्ती","वसंत पंचमी / श्री पंचमी / सरस्वती पूजन"],
 ["2026-10","श्री अपराजिता सिद्धविद्या जयंती","श्री अपराजिता पूजन"],
 ["2030-05","वैशाख पूर्णिमा / बुद्ध पूर्णिमा / कूर्म अवतार जयंती / चण्डिका जयंती","वैशाख पूर्णिमा / बुद्ध पूर्णिमा / कूर्म अवतार जयंती"],
 ["2030-07","गुरु पूर्णिमा / आषाढ़ पूर्णिमा / दक्षिणामूर्ति जयंती / गौरी व्रत समापन","गुरु पूर्णिमा / आषाढ़ पूर्णिमा / गौरी व्रत समापन"],
 ["2030-07","मासिक दुर्गाष्टमी / गुप्त नवरात्र अष्टमी — माँ महागौरी / पार्वती जयंती","मासिक दुर्गाष्टमी / गुप्त नवरात्र अष्टमी — माँ महागौरी"],
 ["partial-2031","श्री बाला सिद्धविद्या जयंती",null],
 ["partial-2031","श्री अन्नपूर्णा सिद्धविद्या जयंती","श्री अन्नपूर्णा जयंती"]
 ]){
 const data=JSON.parse(readFileSync(new URL("../data/festivals/"+file+".json",import.meta.url),"utf8"));
 const original=data.events.find(e=>e.title===oldTitle);assert.ok(original,oldTitle);
 const result=publicDeviJayantiCard(original);
 if(newTitle===null){assert.equal(result,null);continue;}
 assert.equal(result.title,newTitle);assert.equal(result.date,original.date);
 assert.doesNotMatch(result.description,/सिद्धि?विद्या|दक्षिणामूर्ति जयंती|पार्वती जयंती|चण्डिका जयंती/);
 assert.equal(original.title,oldTitle);
 }
 });
