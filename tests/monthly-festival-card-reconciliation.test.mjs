import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {separateMonthlyNavratriCards,mergeMonthlyNavratriCards,mergeMonthlySaraswatiCards,navratriCardKeys,uniqueMonthlyFestivalCards} from "../festival-public-scope.mjs";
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
