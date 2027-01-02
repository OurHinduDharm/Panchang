import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {isPartialFestivalYear,partialFestivalMonth} from "../festival-partial-year.mjs";
import {buildPartialRelease} from "../scripts/generate-partial-festival-release.mjs";
import {selectDhanterasTwoEvenings,selectDhanterasWithoutPradosha} from "../scripts/permanent-seasonal-festival-rules.mjs";
const year=2031;
const rows=Array.from({length:12},(_,i)=>({occurrenceId:"e"+i,contentKey:"पर्व "+i,ruleId:"test",ruleVersion:"1",mode:"automatic"}));
const held={occurrenceId:"held",contentKey:"अनिर्णीत",ruleId:"test",ruleVersion:"1",mode:"automatic"};
const date=i=>year+"-"+String(i+1).padStart(2,"0")+"-01";
const result={calculation:{year,inventory:{year,records:[...rows,held]},automatic:{year,records:[...rows.map((r,i)=>({...r,date:date(i),selectedDate:date(i),calculationStatus:"selected",calculationEvidence:"verified fixture"})),{...held,calculationStatus:"unresolved"}]},
  ruleBindings:[...rows,held].map(r=>({...r,source:"fixture"})),catalogue:{templates:[...rows,held].map(r=>({key:r.contentKey,title:r.contentKey,description:"पूजन",category:"पर्व"}))}},
  coverage:{expected:13,issues:[]},catalogueOutsideBindings:["unmapped"],issues:[{occurrenceId:"held",reason:"calculation-unresolved"}]};
test("selected scope is published only as partial, with held and unbound entries excluded",()=>{
  const data=buildPartialRelease(result,year);
  assert.equal(data.status,"partial");assert.equal(data.completeYear,false);assert.equal(data.eventCount,12);
  assert.equal(data.heldCount,1);assert.equal(data.unboundKeyCount,1);
  assert.ok(isPartialFestivalYear(data,year));
  assert.equal(partialFestivalMonth(data,year,12).events[0].date,"2031-12-01");
  assert.equal(partialFestivalMonth({...data,status:"approved"},year,1),null);
  assert.equal(partialFestivalMonth({...data,events:data.events.slice(1),eventCount:11},year,1),null);
  assert.equal(partialFestivalMonth({...data,events:data.events.map((e,i)=>i?e:{...e,reviewStatus:"needs-review"})},year,1),null);
});
test("independent mismatch, absent coverage, or a selected-row issue blocks export",()=>{
  assert.throws(()=>buildPartialRelease({...result,coverage:null},year));
  assert.throws(()=>buildPartialRelease({...result,coverage:{expected:13,issues:[{reason:"mismatch"}]}},year));
  assert.throws(()=>buildPartialRelease({...result,issues:[...result.issues,{occurrenceId:"e0",reason:"unverified"}]},year));
});


test("every selected occurrence reaches the committed partial cache, including same-day Purnima fasts",()=>{
  for(let year=2031;year<=2040;year++){
    const data=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    assert.ok(isPartialFestivalYear(data,year),year);
    assert.equal(data.eventCount+data.heldCount,data.registeredCount,year);
    const purnimaFasts=data.events.filter(event=>event.title.endsWith(" पूर्णिमा व्रत")&&event.title!=="वट पूर्णिमा व्रत");
    assert.ok(purnimaFasts.length>=11 && purnimaFasts.length<=13,year);
    assert.equal(new Set(purnimaFasts.map(event=>event.date+"|"+event.title)).size,purnimaFasts.length,year);
  }
});

test("ordinary and witnessed repeated-Navami parana and Aparajita publish once",()=>{
 const chaitra=["04-02","04-19","04-08","03-28","04-16","04-05","03-26","04-14","04-03","04-21"];
 const sharad=["10-25","10-14","10-03","10-22","10-11","09-29","10-18","10-07","10-26","10-15"];
 for(let year=2031;year<=2040;year++){
   const data=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const at=(title)=>data.events.filter(event=>event.title===title);
   const ci=at("चैत्र नवरात्र पारण"), sh=at("शारदीय नवरात्र पारण");
   assert.deepEqual(ci.map(x=>x.date),[year+"-"+chaitra[year-2031]]);
   assert.deepEqual(sh.map(x=>x.date),sharad[year-2031]?[year+"-"+sharad[year-2031]]:[]);
   for(const card of [...ci,...sh])assert.equal(card.muhurtaRule,"navratri-parana");
   const vi=at("दशहरा / विजयादशमी"), aa=at("श्री अपराजिता पूजन");
   assert.equal(vi.length,1);
   assert.deepEqual(aa.map(x=>x.date),vi.map(x=>x.date));
   assert.equal(aa[0].hinduTithi,"आश्विन शुक्ल दशमी");
 }
});

test("Dattatreya Jayanti is distinct from general Purnima including three independently verified two-evening outcomes",()=>{
  const dates=["12-28","12-16","12-05","12-24","12-14","12-03","12-22","12-11","12-29","12-17"];
  for(let year=2031;year<=2040;year++){
    const data=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    const cards=data.events.filter(event=>event.title==="दत्तात्रेय जयंती");
    const date=dates[year-2031];
    assert.deepEqual(cards.map(e=>e.date),date?[`${year}-${date}`]:[],year);
    if(date){
      assert.equal(cards[0].hinduTithi,"मार्गशीर्ष शुक्ल पूर्णिमा");
      assert.match(cards[0].articleUrl,/About-Lord-Dattatreya-On-DattJayanti/);
    }
    const general=data.events.filter(e=>e.title==="मार्गशीर्ष पूर्णिमा");
    assert.equal(general.length,1,year);
    if(year===2034)assert.equal(general[0].date,"2034-12-25");
  }
});

test("Magha month markers publish once, including the first sunrise after skipped Pratipada",()=>{
 const title="माघ मास प्रारम्भ";
 for(const [year,date,tithi] of [[2028,"01-13","द्वितीया"],[2029,"01-01","प्रतिपदा"],[2030,"01-20","प्रतिपदा"],[2037,"01-03","द्वितीया"]]){
   const file=year>=2031?`partial-${year}.json`:`${year}-01.json`;
   const data=JSON.parse(readFileSync(new URL(`../data/festivals/${file}`,import.meta.url),"utf8"));
   const cards=data.events.filter(event=>event.title===title);
   assert.deepEqual(cards.map(e=>e.date),[`${year}-${date}`]);
   assert.equal(cards[0].hinduTithi,`माघ कृष्ण ${tithi}`);
   assert.match(cards[0].articleUrl,/About-Bathing-On-Maagh/);
 }
 const december=JSON.parse(readFileSync(new URL("../data/festivals/2028-12.json",import.meta.url),"utf8"));
 assert.ok(!december.events.some(e=>e.title===title));
});

test("Gita Jayanti has its own article and same date as Smarta Mokshada, but no Parana",()=>{
 const dates=["12-24","12-12","12-02","12-21","12-11","11-29","12-18","12-07","12-26","12-14"];
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const cards=events.filter(event=>event.title==="गीता जयंती");
   const fast=events.filter(event=>event.title==="मोक्षदा एकादशी");
   assert.deepEqual(cards.map(e=>e.date),[`${year}-${dates[year-2031]}`]);
   assert.ok(cards[0].articleUrl.endsWith("About-ShimadbhagvatGita-On-Mokshada-Ekadashi.html"));
   assert.ok(!cards[0].muhurtaRule);
   assert.deepEqual(fast.map(e=>e.date),cards.map(e=>e.date));
   assert.equal(fast[0].muhurtaRule,"ekadashi-parana");
   assert.equal(cards[0].hinduTithi,"मार्गशीर्ष शुक्ल एकादशी");
 }
});

test("Kartika month starts publish exactly once per future year with the local sunrise tithi",()=>{
 const dates=["10-31","10-19","10-09","10-28","10-18","10-06","10-25","10-14","11-01","10-21"];
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const cards=events.filter(event=>event.title==="कार्तिक मास प्रारंभ");
   assert.deepEqual(cards.map(e=>e.date),[`${year}-${dates[year-2031]}`]);
   assert.equal(cards[0].hinduTithi,`कार्तिक कृष्ण ${year===2035?"द्वितीया":"प्रतिपदा"}`);
 }
});

test("the regular Bhadrapada Purnima Shraddha is separate from its fast through 2040",()=>{
 const dates=["09-30","09-19","09-08","09-27","09-17","09-05","09-24","09-13","09-02","09-20"];
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const cards=events.filter(e=>e.title==="पूर्णिमा श्राद्ध");
   assert.deepEqual(cards.map(e=>e.date),[year+"-"+dates[year-2031]]);
   assert.equal(cards[0].hinduTithi,"भाद्रपद शुक्ल पूर्णिमा");
   assert.ok(cards[0].articleUrl.includes("Shraaddhs-and-Pitripaksha"));
   assert.ok(events.some(e=>e.title==="भाद्रपद पूर्णिमा व्रत" && !e.title.includes("श्राद्ध")));
 }
});

test("Magha Shraddha retains its nakshatra identity and separate cards through 2040",()=>{
 const dates=["09-27","09-17","10-04","09-25","10-12","10-01","09-21","10-08","09-28","09-18","10-06","09-26","09-16","10-02"];
 for(let year=2027;year<=2040;year++){
   const date=year+"-"+dates[year-2027];
   const name=year<2031?date.slice(0,7):"partial-"+year;
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/${name}.json`,import.meta.url),"utf8"));
   const cards=events.filter(e=>e.title==="मघा श्राद्ध");
   assert.deepEqual(cards.map(e=>e.date),[date]);
   assert.ok(cards[0].articleUrl.includes("Shraaddhs-and-Pitripaksha"));
   if(year>2027)assert.equal(cards[0].hinduTithi,"आश्विन कृष्ण मघा नक्षत्र");
   if(year===2027)assert.ok(events.some(e=>e.date===date&&e.title==="द्वादशी श्राद्ध"));
 }
});

test("Chaturdashi Shraddha is distinct from ordinary rites and withholds unverified times",()=>{
 const dates=["09-28","09-17","10-06","09-26","10-14","10-03","09-22","10-10","09-30","09-18","10-07","09-27","09-17","10-04"];
 for(let year=2027;year<=2040;year++){
   const day=dates[year-2027],date=day&&year+"-"+day;
   const name=year<2031?date.slice(0,7):"partial-"+year;
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/${name}.json`,import.meta.url),"utf8"));
   const cards=events.filter(e=>e.title==="चतुर्दशी श्राद्ध");
   assert.deepEqual(cards.map(e=>e.date),date?[date]:[],year);
   if(!date)continue;
   assert.equal(cards[0].hinduTithi,"आश्विन कृष्ण चतुर्दशी");
   if(year===2037){
     assert.match(cards[0].description,/दोनों दिन अपराह्ण में चतुर्दशी नहीं/);
     assert.equal(cards[0].muhurtaRule,"");
     assert.ok(events.some(e=>e.date==="2037-10-07"&&e.title==="त्रयोदशी श्राद्ध"));
     assert.ok(events.some(e=>e.date==="2037-10-08"&&e.title==="सर्वपितृ अमावस्या"));
   }else{
     assert.match(cards[0].description,/अपराह्ण-व्यापिनी.*शस्त्रादि से दुर्मरण/);
     assert.equal(cards[0].muhurtaRule,undefined);
   }
   if(year===2027){
     assert.ok(cards[0].articleUrl.endsWith("About-Shraaddhs-and-Pitripaksha-on-Mahalaya.html"));
     assert.equal(cards[0].secondaryArticleUrl,"https://ourhindudharm.blogspot.com/p/pitri-tarpan-vidhi.html");
     assert.ok(events.some(e=>e.date===date&&e.title==="त्रयोदशी श्राद्ध"));
     assert.ok(events.some(e=>e.date===date&&e.muhurtaRule==="masik-shivaratri-nishita"));
   }else assert.equal(cards[0].articleUrl,"https://www.transliteral.org/pages/z80503222830/view");
   if(year===2028||year===2036)assert.ok(events.some(e=>e.date===date&&e.title==="मघा श्राद्ध"));
 }
});

test("2037 Chaitra opening appears once on the first of the two Pratipada sunrises",()=>{
 const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2037.json",import.meta.url),"utf8"));
 const rows=events.filter(e=>e.title==="चैत्र नवरात्रि प्रारंभ");
 assert.deepEqual(rows.map(e=>[e.date,e.hinduTithi]),[["2037-03-17","चैत्र शुक्ल प्रतिपदा"]]);
});

test("Bhishma cards keep the two local Madhyahna times separate from Shraddha and other Tarpana days",()=>{
 const common={2031:"01-30",2034:"01-27",2036:"02-05",2038:"02-12",2039:"02-01"};
 const shraddha={2032:"02-18",2033:"02-06",2035:"02-15",2037:"01-24",2040:"02-20"};
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const expected=common[year]?[["भीष्माष्टमी एवं भीष्म तर्पण",year+"-"+common[year]]]:
     shraddha[year]?[["भीष्माष्टमी श्राद्ध",year+"-"+shraddha[year]],...([2032,2033,2035].includes(year)?[["भीष्म तर्पण",year+"-"+shraddha[year]]]:year===2037?[["भीष्म तर्पण","2037-01-25"]]:year===2040?[["भीष्म तर्पण","2040-02-20"]]:[])]:[];
   const cards=events.filter(e=>["भीष्माष्टमी एवं भीष्म तर्पण","भीष्माष्टमी श्राद्ध","भीष्म तर्पण"].includes(e.title));
   assert.deepEqual(cards.map(e=>[e.title,e.date]).sort(),expected.sort(),year);
   for(const e of cards){
     assert.equal(e.hinduTithi,"माघ शुक्ल अष्टमी");
     assert.equal(e.muhurtaRule,e.title==="भीष्म तर्पण"&&[2033,2035].includes(year)?"bhishma-tarpana-local-madhyahna":"",year);
   }
 }
});

test("All ten Govardhan dates are separate date-only cards in the partial release",()=>{
 const dates=["11-15","11-03","10-24","11-11","10-31","10-20","11-08","10-28","11-16","11-05"];
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const found=events.filter(e=>/^(गोवर्धन पूजा|अन्नकूट)(?:$|\s*[\/|])/u.test(e.title));
   assert.deepEqual(found.map(e=>[e.date,e.title,e.hinduTithi,e.muhurtaRule]),[
     [year+"-"+dates[year-2031],"गोवर्धन पूजा / अन्नकूट","कार्तिक शुक्ल प्रतिपदा",""]
   ]);
 }
});

test("Anant Chaturdashi is one regular date-only vrat card per year, not Ganesh Visarjan",()=>{
 const dates=["09-29","09-18","09-08","09-27","09-16","09-04","09-23","09-12","09-01","09-19"];
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const found=events.filter(e=>e.title.includes("अनंत चतुर्दशी"));
   assert.deepEqual(found.map(e=>[e.date,e.title,e.hinduTithi,e.muhurtaRule,e.category]),[
     [year+"-"+dates[year-2031],"अनंत चतुर्दशी","भाद्रपद शुक्ल चतुर्दशी","","व्रत"]
   ]);
   assert.doesNotMatch(found[0].description,/गणेश|विसर्जन/);
   const visarjan=events.filter(e=>e.title.includes("गणेश विसर्जन"));
   assert.deepEqual(visarjan.map(e=>[e.date,e.title,e.hinduTithi,e.muhurtaRule,e.category]),[
     [found[0].date,"श्रीगणेश विसर्जन","भाद्रपद शुक्ल चतुर्दशी","","पर्व"]
   ]);
   if(year===2031)assert.ok(!events.some(e=>e.date==="2031-08-31"&&/अनंत चतुर्दशी|गणेश विसर्जन/.test(e.title)));
 }
});


test("Haritalika is a standalone regular-month date-only fast for all ten released years",()=>{
  const dates=["09-19","09-08","08-28","09-15","09-04","08-24","09-12","09-02","08-22","09-09"];
  for(let year=2031;year<=2040;year++){
    const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    const cards=events.filter(e=>e.title.includes("हरतालिका"));
    assert.deepEqual(cards.map(e=>[e.date,e.title,e.hinduTithi,e.muhurtaRule,e.category.trim()]),[
      [year+"-"+dates[year-2031],"हरतालिका तीज","भाद्रपद शुक्ल तृतीया","","व्रत"]
    ]);
  }
});


test("Gangaur is one distinct Chaitra Gauri Puja card, including the 2034 skipped dawn",()=>{
  const dates=["03-26","04-12","04-02","03-22","04-11","03-30","03-20","04-07","03-27","04-14"];
  for(let year=2031;year<=2040;year++){
    const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    const cards=events.filter(e=>e.title.includes("गणगौर"));
    assert.deepEqual(cards.map(e=>[e.date,e.title,e.hinduTithi,e.muhurtaRule,e.category.trim()]),[
      [year+"-"+dates[year-2031],"गौरी पूजा / गणगौर","चैत्र शुक्ल तृतीया","","पर्व"]
    ]);
    assert.doesNotMatch(cards[0].title,/मत्स्य|मन्वादि|हरतालिका/);
  }
});


test("five named Amavasya labels stay separate from Darsha and do not advertise ritual times",()=>{
 for(const [date,masa] of [["2033-11-21","मार्गशीर्ष"],["2034-11-10","कार्तिक"],
   ["2036-11-17","मार्गशीर्ष"],["2037-12-06","मार्गशीर्ष"],["2040-08-07","श्रावण"]]){
  const year=date.slice(0,4),title=masa+" अमावस्या";
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
  const onDate=events.filter(e=>e.date===date),cards=onDate.filter(e=>e.title===title);
  assert.equal(cards.length,1,date);
  assert.equal(onDate.filter(e=>e.title==="दर्श अमावस्या").length,1,date);
  assert.equal(cards[0].hinduTithi,masa+" कृष्ण अमावस्या");
  assert.match(cards[0].description,/यह दर्श श्राद्ध या किसी अनुष्ठान का समय नहीं है।/);
  assert.ok(!cards[0].muhurtaRule&&!["muhurtaDate","muhurtaStart","muhurtaEnd"].some(k=>Object.hasOwn(cards[0],k)));
  if(year==="2034")assert.equal(onDate.filter(e=>e.title==="दीपावली / लक्ष्मी पूजन").length,1);
 }
});

test("two verified no-sunrise Ratha Yatra cards stay separate from Chandra Darshan and Navratri",()=>{
 for(const date of ["2036-06-25","2037-07-14"]){
  const year=date.slice(0,4);
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
  const rows=events.filter(e=>e.title==="जगन्नाथ रथयात्रा");
  assert.deepEqual(rows.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[[date,"आषाढ़ शुक्ल द्वितीया",""]]);
  const sameDay=events.filter(e=>e.date===date);
  assert.equal(sameDay.filter(e=>e.title==="चन्द्र दर्शन").length,1);
  assert.equal(sameDay.filter(e=>e.title.includes("आषाढ़ गुप्त नवरात्र प्रारम्भ")).length,1);
 }
});

test("exceptional Kalashtami dates and the separate Bhairava appearance do not advertise a puja time",()=>{
 for(const [date,title,masa] of [
  ["2033-07-18","मासिक कालाष्टमी","श्रावण"],
  ["2036-11-11","कालभैरव जयंती","मार्गशीर्ष"],
  ["2039-02-15","मासिक कालाष्टमी","फाल्गुन"],
  ["2039-05-14","मासिक कालाष्टमी","ज्येष्ठ"]
 ]){
  const year=date.slice(0,4);
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
  const rows=events.filter(e=>e.title===title&&e.date===date);
  assert.equal(rows.length,1);
  assert.equal(rows[0].hinduTithi,masa+" कृष्ण अष्टमी");
  assert.match(rows[0].description,/प्रदोष पूजा का समय नहीं|प्रदोष पूजा या पारण का समय नहीं/);
  assert.ok(!["muhurtaStart","muhurtaEnd","muhurtaDate","followingMorningActionDate"].some(k=>Object.hasOwn(rows[0],k)));
  if(title==="कालभैरव जयंती"){
   assert.ok(!events.some(e=>e.title==="मासिक कालाष्टमी"&&/^2036-11-1[01]$/.test(e.date)));
   assert.ok(events.some(e=>e.title==="मासिक कृष्ण जन्माष्टमी"&&e.date==="2036-11-10"));
  }
 }
});

test("2033 Bhadrapada Siddhivinayaka uses the complete first Madhyahna",()=>{
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2033.json",import.meta.url),"utf8"));
  const cards=events.filter(e=>e.title.startsWith("श्री गणेश चतुर्थी"));
  assert.deepEqual(cards.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[
    ["2033-08-28","भाद्रपद शुक्ल चतुर्थी","vinayaka-chaturthi-madhyahna"]
  ]);
  assert.deepEqual(events.filter(e=>e.title==="श्रीगणेश विसर्जन").map(e=>e.date),["2033-09-08"]);
});

test("Only the two verified monthly Shivaratri dates get a calendar-only Pradosha note",()=>{
  const actual=[];
  for(let year=2031;year<=2040;year++){
    const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    for(const card of events.filter(e=>e.description.includes("इस बार चतुर्दशी दोनों रातों के निशीथ में नहीं है"))) {
      actual.push([card.date,card.title,card.hinduTithi]);
      assert.equal(card.muhurtaRule,"masik-shivaratri-nishita");
      assert.match(card.description,/इसे निशीथ पूजा या पारण का समय न समझें/);
    }
    if(year===2037){
      const local=events.filter(e=>e.title==="मासिक शिवरात्रि"&&/^2037-11-0[56]$/.test(e.date));
      assert.deepEqual(local.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[
        ["2037-11-05","कार्तिक कृष्ण चतुर्दशी",""],
      ]);
      assert.match(local[0].description,/6 नवंबर को 00:20–06:26 बजे/);
      assert.match(local[0].description,/निशीथ-मुहूर्त या पारण का समय नहीं/);
    }
  }
  assert.deepEqual(actual,[
    ["2038-11-25","मासिक शिवरात्रि","मार्गशीर्ष कृष्ण चतुर्दशी"],
    ["2040-02-11","मासिक शिवरात्रि","माघ कृष्ण चतुर्दशी"],
  ]);
});

test("2037 Karka is a single date-only card and the neighbouring years keep their rule",()=>{
 for(let y=2031;y<=2040;y++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${y}.json`,import.meta.url),"utf8"));
   const cards=events.filter(e=>e.title==="कर्क संक्रान्ति");
   assert.equal(cards.length,1,y);
   const [card]=cards;
   if(y===2037){
     assert.equal(card.date,"2037-07-16");
     assert.equal(card.muhurtaRule,"karka-sankranti-calendar-only");
     assert.match(card.description,/स्नान-दान का पुण्यकाल यहाँ नहीं दिया गया/);
     for(const key of ["muhurtaStart","muhurtaEnd","muhurtaDate","muhurtaRules"])assert.ok(!Object.hasOwn(card,key),key);
     assert.equal(events.filter(e=>e.title==="जगन्नाथ रथयात्रा"&&e.date==="2037-07-14").length,1);
   }else assert.equal(card.muhurtaRule,"sankranti-punya-kala",y);
 }
});

test("2037 Ratha Saptami is separate from Narmada Jayanti and does not announce a premature bath",()=>{
 const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2037.json",import.meta.url),"utf8"));
 const cards=events.filter(x=>x.title==="रथ सप्तमी / सूर्य जयंती");
 assert.deepEqual(cards.map(x=>x.date),["2037-01-23"]);
 const [card]=cards;
 assert.equal(card.muhurtaRule,"ratha-saptami-calendar-only");
 assert.match(card.description,/स्नान सप्तमी लगने के बाद करें/);
 assert.equal(events.filter(x=>x.title==="नर्मदा जयंती"&&x.date===card.date).length,1);
 assert.equal(events.filter(x=>x.title==="भीष्माष्टमी श्राद्ध"&&x.date==="2037-01-24").length,1);
});

test("2035 Raksha Bandhan stays distinct from ordinary Purnima and its fast",()=>{
  const file=new URL("../data/festivals/partial-2035.json",import.meta.url);
  const {events}=JSON.parse(readFileSync(file,"utf8"));
  const raksha=events.filter(e=>/रक्षाबंधन/.test(e.title));
  assert.deepEqual(raksha.map(e=>[e.date,e.muhurtaRule]),[["2035-08-18","raksha-bandhan-thread"]]);
  for(const title of ["श्रावण पूर्णिमा","श्रावण पूर्णिमा व्रत"])
    assert.deepEqual(events.filter(e=>e.title===title).map(e=>e.date),["2035-08-18"]);
});

test("Dhanteras dual evening requires later sunset, greater overlap, and complete local days",()=>{
  const [d1,d2,d3]=["2039-09-09","2039-09-10","2039-09-11"];
  const at=(date,time)=>date+"T"+time+":00.000Z";
  const sunrise=d=>at(d,"06:00"),sunset=d=>at(d,"18:00");
  const row=(index,startTime,endTime)=>({index,startTime,endTime});
  const start=at(d1,"20:15"),end=at(d2,"18:12");
  const first={date:d1,sunrise:sunrise(d1),sunset:sunset(d1),
    tithis:[row(26,sunrise(d1),start),row(27,start,sunrise(d2))]};
  const later={date:d2,sunrise:sunrise(d2),sunset:sunset(d2),
    tithis:[row(27,sunrise(d2),end),row(28,end,sunrise(d3))]};
  const next={date:d3,sunrise:sunrise(d3)};
  const cycle={monthKind:"regular",windows:[
    {date:d1,start,end:sunrise(d2)},{date:d2,start:sunset(d2),end}
  ],evaluations:[
    {date:d1,pradoshOverlapMs:9*60000},
    {date:d2,pradoshOverlapMs:12*60000,windows:[{label:"मुख्य धनतेरस पूजन — प्रदोष काल"}]}
  ]};
  const decide=(c,f=first,l=later,n=next)=>selectDhanterasTwoEvenings(c,f,l,n);
  assert.deepEqual(decide(cycle),{date:d2,evidence:"dhanteras-dual-pradosha-later-sunset-greater"});
  assert.deepEqual(decide({...cycle,monthKind:"adhika"}),{});
  assert.deepEqual(decide({...cycle,windows:[cycle.windows[0]]}),{});
  assert.deepEqual(decide({...cycle,evaluations:[cycle.evaluations[0],{...cycle.evaluations[1],pradoshOverlapMs:10*60000}]}),{});
  assert.deepEqual(decide({...cycle,windows:[cycle.windows[0],{...cycle.windows[1],end:at(d2,"17:55") }]}),{});
  assert.deepEqual(decide(cycle,{...first,tithis:[first.tithis[1]]}),{});
  const fullEnd=at(d2,"21:00"), pradoshaLimit=at(d2,"20:24");
  const fullLater={...later,tithis:[row(27,sunrise(d2),fullEnd),row(28,fullEnd,sunrise(d3))]};
  const nextWithChaturdashi={...next,tithis:[{index:28}]};
  const completeCycle={...cycle,windows:[cycle.windows[0],{...cycle.windows[1],end:fullEnd}],
    evaluations:[cycle.evaluations[0],{date:d2,pradoshOverlapMs:144*60000,
      windows:[{label:"मुख्य धनतेरस पूजन — प्रदोष काल",start:sunset(d2),end:pradoshaLimit}]}]};
  assert.deepEqual(decide(completeCycle,first,fullLater,nextWithChaturdashi),
    {date:d2,evidence:"dhanteras-dual-pradosha-later-complete"});
  assert.deepEqual(decide(completeCycle,first,fullLater,next),{});
  const clipped={...completeCycle,evaluations:[completeCycle.evaluations[0],{
    ...completeCycle.evaluations[1],windows:[{...completeCycle.evaluations[1].windows[0],end:at(d2,"20:20")}]}]};
  assert.deepEqual(decide(clipped,first,fullLater,nextWithChaturdashi),{});

});

test("2038 is date only; the verified 2039 and ordinary 2040 Dhanteras retain their timing rules",()=>{
  for(const [year,date,rule] of [[2038,"2038-10-26","dhanteras-calendar-only"],[2039,"2039-11-14","dhanteras-muhurta"],[2040,"2040-11-02","dhanteras-muhurta"]]){
    const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    const cards=events.filter(e=>e.title==="धनतेरस / धन्वन्तरि जयंती");
    assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[[date,rule]]);
    if(year===2038){
      assert.match(cards[0].description,/पर्व की तारीख़ है, पूजा या यमदीपदान का मुहूर्त नहीं/);
      assert.doesNotMatch(cards[0].description,/खरीदारी के शुभ|\d+:\d+/);
      assert.equal(cards[0].muhurtaStart,undefined);
      assert.equal(cards[0].muhurtaEnd,undefined);
      assert.equal(cards[0].muhurtaRules,undefined);
    }
    assert.equal(events.filter(e=>e.title==="दीपावली / लक्ष्मी पूजन").length,1);
  }
});

test("Dhanteras no-Pradosha calendar label requires a complete unique later sunrise and midday",()=>{
  const [d1,d2,d3]=["2038-09-09","2038-09-10","2038-09-11"];
  const at=(d,t)=>d+"T"+t+":00.000Z";
  const sunrise=d=>at(d,"06:00"),sunset=d=>at(d,"18:00");
  const part=(index,startTime,endTime)=>({index,startTime,endTime});
  const build=(start,end)=>{
    const first={date:d1,sunrise:sunrise(d1),sunset:sunset(d1),
      tithis:[part(26,sunrise(d1),start),part(27,start,sunrise(d2))]};
    const later={date:d2,sunrise:sunrise(d2),sunset:sunset(d2),
      tithis:[part(27,sunrise(d2),end),part(28,end,sunrise(d3))]};
    const next={date:d3,sunrise:sunrise(d3),tithis:[{index:28}]};
    return [[{date:d1,start,end:sunrise(d2)},{date:d2,start:sunrise(d2),end}],first,later,next];
  };
  const valid=build(at(d1,"20:29"),at(d2,"16:30"));
  assert.deepEqual(selectDhanterasWithoutPradosha(...valid),
    {date:d2,evidence:"dhanteras-no-pradosha-unique-udaya-calendar-only"});
  for(const [start,end] of [
    ["20:21","16:30"],["20:25","16:30"],["20:29","12:00"],["20:29","17:59"],["20:29","18:05"]
  ])assert.deepEqual(selectDhanterasWithoutPradosha(...build(at(d1,start),at(d2,end))),{});
  assert.deepEqual(selectDhanterasWithoutPradosha(valid[0],valid[1],valid[2],{...valid[3],tithis:[{index:29}]}),{});
});

test("2040 Sharad Navratri begins on 7 October without publishing a Ghatasthapana time",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/festivals/partial-2040.json",import.meta.url),"utf8"));
  const cards=data.events.filter(e=>e.title==="शारदीय नवरात्र प्रारम्भ");
  assert.deepEqual(cards.map(e=>e.date),["2040-10-07"]);
  assert.equal(cards[0].hinduTithi,"आश्विन शुक्ल प्रतिपदा");
  assert.equal(cards[0].muhurtaRule,"sharad-navratri-calendar-only");
  assert.equal(cards[0].muhurtaRules,undefined);
  assert.equal(cards[0].muhurtaStart,undefined);
  assert.match(cards[0].description,/घटस्थापना का मुहूर्त नहीं/);
  assert.equal(data.events.filter(e=>e.title==="दशहरा / विजयादशमी"&&e.date==="2040-10-15").length,1);
});

test("2040 Chaitra Saptami has one Kalaratri card; Ram Navami and Parana are unchanged",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/festivals/partial-2040.json",import.meta.url),"utf8"));
  const april=data.events.filter(e=>e.date.startsWith("2040-04"));
  const cards=april.filter(e=>e.title==="नवरात्रि सप्तम - कालरात्रि (महासप्तमी)");
  assert.deepEqual(cards.map(e=>e.date),["2040-04-18"]);
  assert.equal(cards[0].hinduTithi,"चैत्र शुक्ल सप्तमी");
  assert.match(cards[0].description,/माँ कालरात्रि/);
  assert.match(cards[0].description,/दूसरे दिन सूर्योदय के बाद थोड़ी देर/);
  assert.ok(!cards[0].muhurtaRule&&!cards[0].muhurtaStart&&!cards[0].muhurtaEnd);
  assert.deepEqual(april.filter(e=>e.title==="श्रीरामनवमी (स्मार्त)").map(e=>e.date),["2040-04-20"]);
  assert.deepEqual(april.filter(e=>e.title==="चैत्र नवरात्र पारण").map(e=>e.date),["2040-04-21"]);
});

test("Kumbha Tarpana keeps the distinct night and post-Madhyahna dates without times",()=>{
  for (const [year,day,hasTarpana] of [[2032,18,true],[2040,20,true]]) {
    const data=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
    const date=`${year}-02-${day}`;
    const sh=data.events.filter(e=>e.title==="भीष्माष्टमी श्राद्ध");
    const ta=data.events.filter(e=>e.title==="भीष्म तर्पण");
    assert.deepEqual(sh.map(e=>e.date),[date]);
    assert.deepEqual(ta.map(e=>e.date),hasTarpana?[date]:[]);
    if(hasTarpana){
      assert.match(ta[0].description,year===2032?/सूर्यास्त के बाद लगी/:/मध्याह्न के बाद लगी/);
      assert.ok(!ta[0].muhurtaRule&&!ta[0].muhurtaStart&&!ta[0].muhurtaEnd);
    }
  }
});

test("2039 Ashwin kshaya Saptami is a distinct date-only Kalaratri card",()=>{
 const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2039.json",import.meta.url),"utf8"));
 const rows=events.filter(e=>/शारदीय नवरात्र सप्तमी.*कालरात्रि/.test(e.title));
 assert.deepEqual(rows.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[["2039-10-23","आश्विन शुक्ल सप्तमी",""]]);
 for(const [label,date] of [[/शारदीय नवरात्र षष्ठी.*कात्यायनी/,"2039-10-23"],[/^शारदीय नवरात्र महाष्टमी.*महागौरी$/,"2039-10-24"],[/शारदीय नवरात्र महानवमी/,"2039-10-25"],[/^शारदीय नवरात्र पारण$/,"2039-10-26"]]){
   assert.equal(events.filter(e=>e.date===date&&label.test(e.title)).length,1);
 }
});

test("2039 annual Mahashtami is date only and substitutes the same-day monthly card",()=>{
 const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2039.json",import.meta.url),"utf8"));
 const cards=events.filter(e=>e.date==="2039-10-24"&&/महाष्टमी|दुर्गाष्टमी|महागौरी/.test(e.title));
 assert.deepEqual(cards.map(e=>[e.title,e.hinduTithi,e.muhurtaRule]),[
  ["शारदीय नवरात्र महाष्टमी — माँ महागौरी","आश्विन शुक्ल अष्टमी",""]
 ]);
});

test("only the witnessed 2039 Maha Navami card carries the local Homa window",()=>{
 for(let year=2031;year<=2040;year++){
   const {events}=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8"));
   const homa=events.filter(e=>e.muhurtaRule==="sharad-navami-homa-daylight");
   assert.deepEqual(homa.map(({date,title,hinduTithi})=>[date,title,hinduTithi]),year===2039?
    [["2039-10-25","शारदीय नवरात्र महानवमी — माँ सिद्धिदात्री","आश्विन शुक्ल नवमी"]]:[]);
 }
});


test("local 2032 Gupta Skandamata and 2040 Chaitra Mahagauri each publish on the witnessed day only",()=>{
 const load=year=>JSON.parse(readFileSync(new URL(`../data/festivals/partial-${year}.json`,import.meta.url),"utf8")).events;
 const g=load(2032).filter(e=>e.title==="गुप्त नवरात्र पंचमी - स्कन्दमाता");
 assert.deepEqual(g.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[["2032-07-12","आषाढ़ शुक्ल पंचमी",""]]);
 const rows=load(2040),m=rows.filter(e=>e.title==="चैत्र नवरात्र महाष्टमी — माँ महागौरी");
 assert.deepEqual(m.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[["2040-04-20","चैत्र शुक्ल अष्टमी","sandhi-puja"]]);
 assert.deepEqual(rows.filter(e=>e.title==="श्रीरामनवमी (स्मार्त)").map(e=>e.date),["2040-04-20"]);
 assert.deepEqual(rows.filter(e=>e.title==="चैत्र नवरात्र पारण").map(e=>e.date),["2040-04-21"]);
 assert.equal(rows.filter(e=>e.date==="2040-04-20"&&/मासिक दुर्गाष्टमी|अन्नपूर्णा अष्टमी/.test(e.title)).length,0);
 for(const [year,date,rama,parana] of [
   [2031,"2031-03-31","2031-04-01","2031-04-02"],[2035,"2035-04-15","2035-04-16","2035-04-16"],
   [2032,"2032-04-18","2032-04-19","2032-04-19"],[2033,"2033-04-07","2033-04-07","2033-04-08"],
   [2034,"2034-03-27","2034-03-28","2034-03-28"],[2036,"2036-04-04","2036-04-05","2036-04-05"],
   [2037,"2037-03-25","2037-03-25","2037-03-26"],[2038,"2038-04-13","2038-04-13","2038-04-14"],
   [2039,"2039-04-02","2039-04-03","2039-04-03"]
 ]){
   const rows=load(year);
   assert.deepEqual(rows.filter(e=>e.title===m[0].title).map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[[date,"चैत्र शुक्ल अष्टमी",""]]);
   assert.equal(rows.filter(e=>e.title==="मासिक दुर्गाष्टमी"&&e.hinduTithi==="चैत्र शुक्ल अष्टमी").length,0);
   assert.deepEqual(rows.filter(e=>e.title==="श्रीरामनवमी (स्मार्त)").map(e=>e.date),[rama]);
   assert.deepEqual(rows.filter(e=>e.title==="चैत्र नवरात्र पारण").map(e=>e.date),[parana]);
 }
 for(const [year,date] of [[2031,"2031-03-31"],[2035,"2035-04-15"]]){
   const rows=load(year);
   assert.match(rows.find(e=>e.title===m[0].title&&e.date===date).description,/सूर्यास्त के बाद/);
 }
});

test("2033 local Navratri dates remain distinct from both monthly Skanda Shashthi cards",()=>{
 const {events,heldCount}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2033.json",import.meta.url),"utf8"));
 assert.equal(heldCount,0);
 for(const [title,date,hinduTithi] of [
  ["गुप्त नवरात्र षष्ठी - कात्यायनी","2033-07-02","आषाढ़ शुक्ल षष्ठी"],
  ["शारदीय नवरात्र पंचमी — माँ स्कन्दमाता","2033-09-28","आश्विन शुक्ल पंचमी"]
 ]) assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[[date,hinduTithi,""]]);
 for(const date of ["2033-07-02","2033-09-29"])
  assert.equal(events.filter(e=>e.date===date&&e.title==="मासिक स्कन्द षष्ठी").length,1);
});

test("Future Ganga Dashahara has one source-backed card with no speculative clock time",()=>{
 const chose={2031:"05-31",2032:"06-18",2033:"06-07",2034:"05-27",2035:"06-15",2036:"06-03",2037:"05-24",2038:"06-12",2039:"06-02",2040:"06-20"};
 for(let y=2031;y<=2040;y++){
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
  const cards=events.filter(r=>r.title==="गंगा दशहरा");
  assert.deepEqual(cards.map(r=>r.date),chose[y]?[y+"-"+chose[y]]:[]);
  if(cards.length){
   assert.equal(cards[0].hinduTithi,(y===2037?"अधिक ":"")+"ज्येष्ठ शुक्ल दशमी");
   assert.ok(!cards[0].muhurtaRule);
   assert.match(cards[0].articleUrl,/about-Godess-Ganga-on-ganga-dussehra/);
  }
 }
});

test("the witnessed 2031 Ahoi card stays distinct from the Radha Kund night",()=>{
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2031.json",import.meta.url),"utf8"));
  const ahoi=events.filter(e=>e.title==="अहोई अष्टमी");
  assert.deepEqual(ahoi.map(e=>[e.date,e.muhurtaRule]),[["2031-11-07",""]]);
  assert.deepEqual(events.filter(e=>e.title==="राधाकुण्ड स्नान").map(e=>e.date),["2031-11-06"]);
});

test("future Ahoi, Jitiya, and Har Chhath expose only the checked calendar dates",()=>{
  const expected={
    "अहोई अष्टमी":["11-07","10-25","10-15","11-03","10-23","10-12","10-31","10-21","11-09","10-27"],
    "जीवित्पुत्रिका व्रत (जितिया)":["10-08","09-26","09-16","10-05","09-25","09-13","10-02","09-22","09-11","09-28"],
    "हलषष्ठी (हरछठ)":["08-08","08-26","08-16","09-04","08-24","08-13","09-01","08-21","08-10","08-27"]
  };
  for(let year=2031;year<=2040;year++){
    const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
    for(const [title,dates] of Object.entries(expected)){
      const d=dates[year-2031], rows=events.filter(r=>r.title===title);
      assert.deepEqual(rows.map(r=>[r.date,r.muhurtaRule]),d?[[year+"-"+d,""]]:[],year+" "+title);
      if(title==="हलषष्ठी (हरछठ)")assert.equal(rows[0].description.includes("सूर्योदय की षष्ठी"),[2033,2034,2038,2039].includes(year));
    }
  }
});

test("2041–2050 publication includes ordinary cycles without counting held cases as cards",()=>{
  for(let y=2041;y<=2050;y++){
    const data=JSON.parse(readFileSync(new URL(`../data/festivals/partial-${y}.json`,import.meta.url),"utf8"));
    assert.ok(isPartialFestivalYear(data,y),y);
    assert.equal(data.eventCount+data.heldCount,data.registeredCount,y);
    assert.ok(Number.isInteger(data.heldCount)&&data.heldCount>=0,y);
    for(let m=1;m<=12;m++)assert.ok(partialFestivalMonth(data,y,m)?.events.length,`${y}-${m}`);
    const fasts=data.events.filter(e=>e.muhurtaRule==="ekadashi-parana"&&e.title.includes("एकादशी"));
    const fullMoons=data.events.filter(e=>e.title.endsWith(" पूर्णिमा व्रत")&&e.title!=="वट पूर्णिमा व्रत");
    assert.ok(fasts.length>=24&&fasts.length<=26,y);
    assert.ok(fullMoons.length>=12&&fullMoons.length<=13,y);
  }
});

test("Tulasi and both Vat observances use verified local dates without replacing fast or full-moon cards",()=>{
 const dates=[
  ["11-05","05-29","06-14"],["11-24","05-19","06-03"],["11-14","06-07","06-22"],
  ["11-02","05-27","06-10"],["11-21","05-16","06-29"],["11-10","06-04","06-18"],
  ["10-30","05-24","06-08"],["11-17","06-11","06-26"],["11-06","05-31","06-15"],
  ["11-25","05-20","06-05"]
 ];
 const titles=["तुलसी विवाह","वट सावित्री व्रत","वट पूर्णिमा व्रत"];
 for(let y=2041;y<=2050;y++){
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
  for(const [i,title] of titles.entries()){
   const cards=events.filter(r=>r.title===title);
   assert.equal(cards.length,1,y+" "+title);
   assert.equal(cards[0].date,y+"-"+dates[y-2041][i],title);
   assert.equal(cards[0].muhurtaRule||"","");
  }
  assert.equal(events.filter(r=>r.title==="देवउठनी एकादशी").length,1);
  assert.equal(events.filter(r=>r.title==="ज्येष्ठ पूर्णिमा").length,1);
  assert.equal(events.filter(r=>r.title==="ज्येष्ठ पूर्णिमा व्रत").length,1);
 }
});

test("2031–2040 Tulasi and Vat cards are separate, including the first complete Amavasya in 2038 and 2039",()=>{
 const dates=[["11-25","05-21","06-05"],["11-14","06-08","06-23"],["11-04","05-28","06-12"],["11-23","05-18","06-02"],["11-12","06-06","06-20"],["10-31","05-25","06-08"],["11-19","05-15","06-27"],["11-08","06-02","06-17"],["11-27","05-22","06-06"],["11-15","06-09","06-24"]];
 const titles=["तुलसी विवाह","वट सावित्री व्रत","वट पूर्णिमा व्रत"];
 for(let y=2031;y<=2040;y++){
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
  for(const [i,title] of titles.entries()){
   const cards=events.filter(r=>r.title===title);
   assert.deepEqual(cards.map(r=>[r.date,r.muhurtaRule||""]),[[y+"-"+dates[y-2031][i],""]],y+" "+title);
  }
 }
});

test("the complete first sunrise day resolves two distinct Goddess Jayantis without a worship time",()=>{
 for(const [y,title,date] of [[2042,"श्री पार्वती जयंती","2042-06-25"],[2046,"श्री कुब्जिका जयंती","2046-05-03"]]){
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
  assert.deepEqual(events.filter(r=>r.title===title).map(r=>[r.date,r.muhurtaRule||""]),[[date,""]]);
 }
});

test("local Upakarma and November monthly Krishna dates remain calendar-only",()=>{
 for(const [y,date,title,rule] of [
  [2041,"2041-08-30","सामवेदियों का उपाकर्म",""],
  [2046,"2046-11-21","मासिक कृष्ण जन्माष्टमी","monthly-krishna-calendar-only"],
  [2050,"2050-08-21","सामवेदियों का उपाकर्म",""]
 ]){
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
  const cards=events.filter(r=>r.title===title&&r.date===date);
  assert.deepEqual(cards.map(r=>[r.date,r.muhurtaRule||""]),[[date,rule]]);
  if(y===2050)assert.equal(cards[0].hinduTithi,"अधिक भाद्रपद शुक्ल हस्त नक्षत्र");
  if(y===2046)assert.equal(events.filter(r=>r.date===date&&r.title==="कालभैरव जयंती").length,1);
 }
});

test("two Adyakali date-only cards are independent of Janmashtami and Kalashtami identities",()=>{
 const title="श्री काली (आद्याकाली) महाविद्या जयंती";
 for(const [year,date] of [[2048,"2048-08-31"],[2049,"2049-08-20"]]){
  const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
  const rows=events.filter(e=>e.title===title);
  assert.deepEqual(rows.map(r=>[r.date,r.hinduTithi,r.muhurtaRule]),[[date,"भाद्रपद कृष्ण अष्टमी",""]]);
 }
});

test("Narada, Proshthapadi Purnima Shraddha and Kansa releases only add their unique date cards",()=>{
  for(const [y,date,title] of [[2043,"2043-05-24","देवर्षि नारद जी की जयन्ती"],
      [2047,"2047-09-03","पूर्णिमा श्राद्ध"],[2049,"2049-11-04","कंस वध"]]){
    const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
    assert.deepEqual(events.filter(r=>r.title===title).map(r=>[r.date,r.muhurtaRule||""]),[[date,""]]);
  }
});

test("six Dhumavati and Kamala dates preserve distinct date-only Mahavidya cards",()=>{
 const D="श्री धूमावती महाविद्या जयंती",K="श्री कमला महाविद्या जयंती";
 for(const [y,date,title] of [[2042,"2042-05-27",D],[2045,"2045-06-22",D],
   [2046,"2046-10-29",K],[2049,"2049-06-09",D],[2050,"2050-05-29",D],[2050,"2050-11-14",K]]){
    const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
    assert.deepEqual(events.filter(r=>r.title===title).map(r=>[r.date,r.muhurtaRule||""]),[[date,""]]);
 }
});

test("forty restored Panchami calendar cards remain standalone and time-free",()=>{
 const fixture={
  2031:["03-13","04-26"],2032:["04-01","05-14"],2033:["03-21","05-03"],2034:["03-10","04-23"],2035:["03-29","05-12"],
  2036:["03-17","04-30"],2037:["03-06","04-20"],2038:["03-25","05-09"],2039:["03-15","04-28"],2040:["04-02","05-16"],
  2041:["03-23","05-05"],2042:["03-12","04-24"],2043:["03-30","05-13"],2044:["03-18","05-02"],2045:["03-07","04-22"],
  2046:["03-26","05-11"],2047:["03-16","04-30"],2048:["03-05","05-18"],2049:["03-24","05-07"],2050:["03-13","04-26"]
 };
 for(const [year,dates] of Object.entries(fixture)){
   const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
   for(const [i,title] of ["रंग पंचमी","आदि शंकराचार्य जयंती"].entries())
      assert.deepEqual(events.filter(r=>r.title===title).map(r=>[r.date,r.muhurtaRule||""]),[[year+"-"+dates[i],""]]);
   assert.equal(events.some(r=>r.title==="श्री आदि शंकराचार्य एवं सूरदास जयंती"),false);
 }
});

test("the two witnessed local dates are standalone calendar cards without new ritual times",()=>{
  for(const [y,date,title,companion] of [
    [2042,"2042-09-29","प्रतिपदा श्राद्ध","पूर्णिमा श्राद्ध"],
    [2046,"2046-11-26","श्री बाला त्रिपुरसुंदरी जयंती","मासिक शिवरात्रि"]
  ]){
    const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+y+".json",import.meta.url),"utf8"));
    assert.deepEqual(events.filter(r=>r.title===title).map(r=>[r.date,r.muhurtaRule||"",r.muhurtaRules||[]]),[[date,"",[]]]);
    assert.equal(events.filter(r=>r.title===companion&&r.date===date).length,1);
  }
});

test("Pithoragarh 2046 Batuk Bhairav is one local Dashami card without a puja time",()=>{
  const {events,heldCount}=JSON.parse(readFileSync(new URL("../data/festivals/partial-2046.json",import.meta.url),"utf8"));
  const cards=events.filter(r=>r.title==="श्री बटुक भैरव जयंती");
  assert.deepEqual(cards.map(r=>[r.date,r.hinduTithi,r.muhurtaRule||"",r.muhurtaRules||[]]),
    [["2046-06-13","ज्येष्ठ शुक्ल दशमी","",[]]]);
  assert.equal(heldCount,0);
});


test("2031–2040 draft partial caches retain canonical date and Hindi title ordering",()=>{
  for(let year=2031;year<=2040;year++){
    const {events}=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+year+".json",import.meta.url),"utf8"));
    assert.deepEqual(events,[...events].sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,"hi")),String(year));
  }
});
