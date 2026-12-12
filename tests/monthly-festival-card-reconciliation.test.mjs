import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {EclipticGeoMoon}=require("astronomy-engine");
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {separateMonthlyNavratriCards,mergeMonthlyNavratriCards,mergeMonthlySaraswatiCards,navratriCardKeys,uniqueMonthlyFestivalCards} from "../festival-public-scope.mjs";
import {shravanaFirstPadaWindow,selectSaraswatiSouthDates} from "../saraswati-muhurta.mjs";
const root=new URL("../data/festivals/",import.meta.url);
const month=name=>JSON.parse(readFileSync(new URL(name+".json",root),"utf8")).events;
const dyn=(date,title,navratriFamily,navratriTithiIndex)=>({date,title,navratriFamily,navratriTithiIndex,calculationStatus:"tithi-derived",reviewStatus:"needs-review"});
test("2030 February screenshot: first crescent and Magha Gupta start are separate, and no duplicate start",()=>{
 const source=month("2030-02");
 const original=structuredClone(source);
 const calculated=dyn("2030-02-03","माघ गुप्त नवरात्र प्रारम्भ","magha-gupta",0);
 const initial=separateMonthlyNavratriCards(source);
 const final=mergeMonthlyNavratriCards(initial,{recognized:true,events:[calculated]});
 for(const rows of [initial,final]){
   const same=rows.filter(e=>e.date==="2030-02-03");
   assert.equal(same.length,2);
   assert.equal(same.filter(e=>e.title==="चन्द्र दर्शन").length,1);
   const nav=same.find(e=>e.title.includes("गुप्त नवरात्र"));
   assert.equal(nav.reviewStatus,"approved");
   assert.ok(nav.articleUrl.includes("About-Gupt-Navratris"));
   assert.ok(nav.secondaryArticleUrl.includes("Shailputriji"));
   assert.ok(nav.description.includes("घटस्थापना"));
   assert.ok(!same.find(e=>e.title==="चन्द्र दर्शन").description.includes("नवरात्र"));
   assert.equal(same.find(e=>e.title==="चन्द्र दर्शन").articleUrl,undefined);
 }
 assert.deepEqual(source,original);
});
test("all 2026–2030 monthly files: known mixed cards split, no duplicate same-day title, no date changes",()=>{
 const files=readdirSync(root).filter(n=>/^20(?:26|27|28|29|30)-\d\d\.json$/.test(n));
 assert.equal(files.length,60);
 const changed=[];
 for(const file of files){
   const source=month(file.slice(0,-5));
   const rows=separateMonthlyNavratriCards(source);
   assert.deepEqual(separateMonthlyNavratriCards(rows),rows,file+" idempotent");
   assert.equal(new Set(rows.map(e=>e.date+"|"+e.title)).size,rows.length,file);
   for(const row of rows)assert.ok(source.some(e=>e.date===row.date),row.title);
   for(const e of source.filter(e=>!rows.some(r=>r.title===e.title&&r.date===e.date)))changed.push([e.date,e.title]);
   // Feed a synthetic runtime event for each already represented role,
   // including multi-deity kshaya cards. No extra copy may appear.
   const generated=rows.flatMap(e=>navratriCardKeys(e).map(key=>{const [family,index]=key.split(":");return dyn(e.date,"dynamic "+key,family,Number(index));}));
   const merged=mergeMonthlyNavratriCards(rows,{recognized:true,events:generated});
   assert.equal(merged.length,rows.length,file);
 }
 assert.ok(changed.length>=20,JSON.stringify(changed));
 console.log("MONTHLY_COMPOUND_CARD_AUDIT="+JSON.stringify(changed));
});
test("2030 July three different rites and combined kshaya worship preserved without repeats",()=>{
 const rows=separateMonthlyNavratriCards(month("2030-07"));
 const july2=rows.filter(e=>e.date==="2030-07-02");
 for(const title of ["जगन्नाथ रथयात्रा","चन्द्र दर्शन","आषाढ़ गुप्त नवरात्र द्वितीया — माँ ब्रह्मचारिणी"])assert.ok(july2.some(e=>e.title===title),title);
 const july7=rows.filter(e=>e.date==="2030-07-07");
 const nav=july7.find(e=>e.title.includes("कात्यायनी"));
 assert.deepEqual(navratriCardKeys(nav),["ashadha-gupta:5","ashadha-gupta:6"]);
 assert.ok(july7.some(e=>e.title==="भानु सप्तमी"));
});
test("reviewed dates remain at reference location; other city can use computed single-role date",()=>{
 const original={date:"2030-02-03",title:"माघ गुप्त नवरात्र प्रारम्भ",hinduTithi:"माघ शुक्ल प्रतिपदा",reviewStatus:"approved"};
 const generated=dyn("2030-02-04","माघ गुप्त नवरात्र प्रारम्भ","magha-gupta",0);
 assert.deepEqual(mergeMonthlyNavratriCards([original],{recognized:true,events:[generated]},true),[original]);
 assert.deepEqual(mergeMonthlyNavratriCards([original],{recognized:true,events:[generated]},false),[generated]);
 assert.deepEqual(mergeMonthlyNavratriCards([original],{recognized:false,events:[]}),[original]);
});
test("Balidan has no invented time; Shravana onset belongs to its local sunrise day",()=>{
 const widget=readFileSync(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
 const start=widget.indexOf('var uttaraWindow=');
 const visarjana=widget.indexOf('var shravanaSpan=',start);
 const end=widget.indexOf('var southern=',visarjana);
 assert.ok(start>=0&&visarjana>start&&end>visarjana,"separate Saraswati selection blocks exist");
 const balidanBlock=widget.slice(start,visarjana);
 const visarjanaBlock=widget.slice(visarjana,end);
 assert.match(balidanBlock,/findNakshatraInterval\(p,"उत्तराषाढ़ा",sunrise,sunset\)/);
 assert.doesNotMatch(balidanBlock,/setSaraswatiTimeWindow|muhurtaStart|muhurtaEnd/);
 assert.match(visarjanaBlock,/findNakshatraInterval\(p,"श्रवण",sunrise,nextSunrise,true\)/);
 assert.match(visarjanaBlock,/shravanaSpan\.start>sunrise&&shravanaSpan\.start<nextSunrise/);
 assert.match(visarjanaBlock,/continuation\.start\.getTime\(\)===shravanaSpan\.end\.getTime\(\)/);
 assert.match(visarjanaBlock,/shravanaFirstPadaWindow\(shravanaSpan/);
 assert.match(visarjanaBlock,/श्रवण का प्रथम पाद/);
});
test("Shravana first-pada solver locates both 280° and 283°20′ and rejects Uttarashadha",()=>{
 const span={start:new Date(0),end:new Date(20000)};
 // The fixture starts before Shravana so both edges must be solved.
 const moonAt=t=>279+t*0.0005;
 const result=shravanaFirstPadaWindow(span,moonAt);
 assert.ok(result);
 assert.ok(Math.abs(result.start.getTime()-2000)<500);
 assert.ok(Math.abs(result.end.getTime()-8667)<500);
 assert.equal(shravanaFirstPadaWindow(span,t=>266+2/3+t*0.0005),null);
 assert.equal(shravanaFirstPadaWindow({start:span.start,end:new Date(4000)},moonAt),null,
   "an interval that ends within the pada does not establish its end");
});
test("Saraswati approved and computed versions share one card per ritual, separate phases remain",()=>{
 const source=month("2027-10").filter(e=>/सरस्वती/.test(e.title));
 const computed=[{date:"2027-10-06",title:"देवी सरस्वती का आवाहन / स्थापना",saraswatiRitual:"avahana",muhurtaStart:"2027-10-06T09:00:00Z",muhurtaEnd:"2027-10-06T10:00:00Z"},
 {date:"2027-10-07",title:"देवी सरस्वती का मुख्य पूजन",saraswatiRitual:"puja"},
 {date:"2027-10-08",title:"देवी सरस्वती की उत्तरपूजा / बलिदान",saraswatiRitual:"balidan"},
 {date:"2027-10-09",title:"देवी सरस्वती का विसर्जन / उद्वासन",saraswatiRitual:"visarjana"}];
 const result=mergeMonthlySaraswatiCards(source,computed);
 assert.equal(result.length,4);
 assert.equal(result[0].reviewStatus,"approved");
 assert.equal(result[0].muhurtaStart,computed[0].muhurtaStart);
 assert.deepEqual(mergeMonthlySaraswatiCards(source,[]),source);
 assert.equal(uniqueMonthlyFestivalCards([source[0],source[0]]).length,1);
});
test("2030 July: the independently reviewed Saptami survives the stale composite",()=>{
 const source=month("2030-07");
 const before=structuredClone(source);
 // #899 (Pithoragarh): July 7 Shashthi, July 8 Saptami and skipped Ashtami.
 const family="ashadha-gupta";
 const shashthi={...dyn("2030-07-07","आषाढ़ गुप्त नवरात्र षष्ठी — माँ कात्यायनी",family,5),navratriSunriseTithiIndex:5};
 const saptami={...dyn("2030-07-08","आषाढ़ गुप्त नवरात्र सप्तमी — माँ कालरात्रि",family,6),navratriSunriseTithiIndex:6,articleUrl:"https://ourhindudharm.blogspot.com/2013/10/About-KalratriMaa-On-Navratri.html"};
 const ashtami={...dyn("2030-07-08","आषाढ़ गुप्त नवरात्र सप्तमी (क्षय अष्टमी) — माँ महागौरी",family,7),navratriSunriseTithiIndex:6};
 const final=mergeMonthlyNavratriCards(source,{recognized:true,events:[shashthi,saptami,ashtami]},true);
 assert.deepEqual(final.filter(e=>e.title.includes("कालरात्रि")).map(e=>[e.date,e.articleUrl]),[[saptami.date,saptami.articleUrl]]);
 assert.deepEqual(final.filter(e=>e.title.includes("कात्यायनी")).map(e=>e.date),[shashthi.date]);
 assert.deepEqual(final.filter(e=>e.title.includes("माँ महागौरी")).map(e=>[e.date,e.title]),[[ashtami.date,ashtami.title]]);
 assert.ok(final.some(e=>e.date===shashthi.date&&e.title==="भानु सप्तमी"));
 for(const title of ["मासिक दुर्गाष्टमी","श्री पार्वती जयंती"])assert.ok(final.some(e=>e.date===saptami.date&&e.title===title));
 for(const events of [[shashthi,saptami],[shashthi,saptami,{...ashtami,navratriSunriseTithiIndex:7}]]){
   const fallback=mergeMonthlyNavratriCards(source,{recognized:true,events},true);
   assert.ok(fallback.some(e=>e.date===shashthi.date&&e.title.includes("कात्यायनी एवं कालरात्रि")));
 }
 assert.deepEqual(source,before);
});
test("October 2026: the two spellings of the same Sharad Tritiya keep one approved card",()=>{
 const rows=separateMonthlyNavratriCards(month("2026-10"));
 const tritiya=rows.filter(e=>e.date==="2026-10-13"&&navratriCardKeys(e).includes("sharad:2"));
 assert.equal(tritiya.length,1);
 assert.match(tritiya[0].title,/चन्द्रघण्टा/);
 assert.match(tritiya[0].articleUrl,/ChadraghantaMaa/);
 assert.equal(tritiya[0].reviewStatus,"approved");
});

test("South Saraswati Puja and main Nakshatra Puja retain independent identities",()=>{
 const stored=[{date:"2033-10-03",title:"दक्षिण सरस्वती पूजा",reviewStatus:"approved"},{date:"2033-10-03",title:"सरस्वती बलिदान",reviewStatus:"approved"},{date:"2033-10-03",title:"सरस्वती विसर्जन",reviewStatus:"approved"}];
 const computed=[{date:"2033-10-02",title:"सरस्वती पूजा",saraswatiRitual:"puja"}];
 const result=mergeMonthlySaraswatiCards(stored,computed);
 assert.equal(result.length,4);
 assert.ok(stored.every(e=>result.some(x=>x.date===e.date&&x.title===e.title)));
});

test("2035 Mula second angular pada is clipped to local sunrise, not midnight",async()=>{
 const {mulaSecondPadaWindow}=await import("../saraswati-muhurta.mjs");
 const {getAyanamsa}=require("@ishubhamx/panchangam-js");
 const at=t=>EclipticGeoMoon(new Date(t)).lon-getAyanamsa(new Date(t));
 const span={start:"2035-10-07T19:41:00+05:30",end:"2035-10-08T22:36:00+05:30"};
 const sunrise="2035-10-08T06:06:00+05:30",sunset="2035-10-08T18:06:00+05:30";
 const w=mulaSecondPadaWindow(span,sunrise,sunset,at);
 assert.ok(w);
 assert.equal(+w.start,Date.parse(sunrise));
 assert.ok(Math.abs(+w.end-Date.parse("2035-10-08T09:08:00+05:30"))<=120000,w.end.toISOString());
 assert.equal(mulaSecondPadaWindow(span,sunrise,sunset,()=>NaN),null);
 assert.equal(mulaSecondPadaWindow(span,"2035-10-08T12:00:00+05:30",sunset,at),null);
});
test("Principal Saraswati puja uses distinct overnight and daytime windows",async()=>{
 const {principalSaraswatiWindow}=await import("../saraswati-muhurta.mjs");
 const {getAyanamsa}=require("@ishubhamx/panchangam-js");
 const at=t=>EclipticGeoMoon(new Date(t)).lon-getAyanamsa(new Date(t));
 const sunrise="2035-10-09T06:07:00+05:30",sunset="2035-10-09T18:05:00+05:30";
 const w=principalSaraswatiWindow({start:"2035-10-08T22:36:00+05:30",end:"2035-10-10T01:36:00+05:30"},sunrise,sunset,at);
 assert.equal(+w.start,Date.parse(sunrise));
 assert.equal(+w.end,Date.parse("2035-10-09T12:06:00+05:30"));
 const d=principalSaraswatiWindow({start:"2026-10-17T09:47:00+05:30",end:"2026-10-18T10:00:00+05:30"},"2026-10-17T06:21:00+05:30","2026-10-17T17:50:00+05:30",at);
 assert.ok(Math.abs(+d.start-Date.parse("2026-10-17T15:32:00+05:30"))<=60000);
 const early=principalSaraswatiWindow({start:"2027-10-07T04:28:00+05:30",end:"2027-10-08T07:15:00+05:30"},"2027-10-07T06:17:00+05:30","2027-10-07T17:51:00+05:30",at);
 assert.ok(early);
 assert.ok(Math.abs(+early.start-Date.parse("2027-10-07T11:09:00+05:30"))<=180000,early.start.toISOString());
 assert.equal(+early.end,Date.parse("2027-10-07T17:51:00+05:30"));
});


test("South Saraswati Puja and Vidyarambham use local Navami/Dashami sunrise ownership",()=>{
 const makeDays=()=>Array.from({length:5},(_,i)=>{
  const date="2030-10-"+String(4+i).padStart(2,"0");
  const next="2030-10-"+String(5+i).padStart(2,"0");
  return {date,sunrise:date+"T06:00:00Z",sunset:date+"T18:00:00Z",nextSunrise:next+"T06:00:00Z"};
 });
 const days=makeDays();
 const ordinary=selectSaraswatiSouthDates(
  {start:"2030-10-05T01:00:00Z",end:"2030-10-06T01:00:00Z"},
  {start:"2030-10-06T01:00:00Z",end:"2030-10-07T01:00:00Z"},days);
 assert.deepEqual(ordinary,{southDate:"2030-10-05",vidyarambhamDate:"2030-10-06",vidyarambhamEvidence:"vidyarambham-next-local-dashami"});
 const skipped=selectSaraswatiSouthDates(
  {start:"2030-10-05T08:00:00Z",end:"2030-10-05T16:00:00Z"},
  {start:"2030-10-05T16:00:00Z",end:"2030-10-06T07:00:00Z"},days);
 assert.equal(skipped.southDate,"2030-10-05");
 assert.equal(skipped.vidyarambhamDate,"2030-10-06");
});

test("repeated Navami Vidyarambham compares actual Dashami morning overlap",()=>{
 const days=Array.from({length:5},(_,i)=>{
  const date="2030-10-"+String(4+i).padStart(2,"0");
  const next="2030-10-"+String(5+i).padStart(2,"0");
  return {date,sunrise:date+"T06:00:00Z",sunset:date+"T18:00:00Z",nextSunrise:next+"T06:00:00Z"};
 });
 const navami={start:"2030-10-05T01:00:00Z",end:"2030-10-06T07:00:00Z"};
 const earlier=selectSaraswatiSouthDates(navami,
  {start:"2030-10-06T07:00:00Z",end:"2030-10-07T06:30:00Z"},days);
 assert.deepEqual(earlier,{southDate:"2030-10-05",vidyarambhamDate:"2030-10-06",vidyarambhamEvidence:"vidyarambham-repeated-navami-longer-morning"});
 const later=selectSaraswatiSouthDates(navami,
  {start:"2030-10-06T10:00:00Z",end:"2030-10-07T08:00:00Z"},days);
 assert.deepEqual(later,{southDate:"2030-10-05",vidyarambhamDate:"2030-10-07",vidyarambhamEvidence:"vidyarambham-repeated-navami-unique-dashami"});
});

test("live Saraswati monthly builder adds independent South Puja and Vidyarambham cards",()=>{
 const widget=readFileSync(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
 assert.match(widget,/selectSaraswatiSouthDates\(mergedTithiSpan\(8\),mergedTithiSpan\(9\),localObservanceDays\)/);
 assert.match(widget,/addSaraswatiEvent\(found,southern\.southDate,"दक्षिण सरस्वती पूजा"/);
 assert.match(widget,/addSaraswatiEvent\(found,southern\.vidyarambhamDate,"विद्यारम्भम्"/);
});
