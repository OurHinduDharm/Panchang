import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {isCalculatedFestivalYear} from "../festival-partial-year.mjs";
import {firstMonthWindow} from "../scripts/first-festival-month-window.mjs";
import {generateYear,generateAnnualPanchangBoundary} from "../scripts/generate-annual-dwadashi-review.mjs";
import {calculateDirectAnnualScope} from "../scripts/calculate-direct-annual-scope.mjs";
import {buildPartialRelease} from "../scripts/build-partial-festival-release.mjs";
import {DIRECT_FESTIVAL_BOUNDARY_DAYS} from "../scripts/annual-adjacent-monthly-cycles.mjs";
import {annualFestivalPanchangSampler} from "../scripts/annual-festival-panchang-sample.mjs";

test("calculation supports 2050 and rejects 2051 before loading work",()=>{
 assert.equal(isCalculatedFestivalYear(2050),true);
 assert.equal(isCalculatedFestivalYear(2051),false);
 assert.equal(firstMonthWindow(2050,12).includes("2050-12-31"),true);
 assert.throws(()=>firstMonthWindow(2051,1),/Invalid early festival month/);
});

for(const year of [2041,2042,2043,2044,2045,2046,2047,2048,2049,2050])test("verified annual extension decisions: "+year,{timeout:150000},async()=>{
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url)));
 const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const sample=annualFestivalPanchangSampler(astronomy);
 const {annualReview:annual}=await generateYear(year,{location,includeLegacyCatalogue:false,includeLocalEclipseEvidence:true,samplePanchang:sample});
 const prev=generateAnnualPanchangBoundary(year-1,location,"end",DIRECT_FESTIVAL_BOUNDARY_DAYS,sample);
 const next=generateAnnualPanchangBoundary(year+1,location,"start",DIRECT_FESTIVAL_BOUNDARY_DAYS+1,sample);
 const result=calculateDirectAnnualScope({annual,previous:prev,next,catalogue,astronomy});
 assert.deepEqual(result.coverage?.issues,[],JSON.stringify(result.issues));
 const {events}=buildPartialRelease(result,year);
 const dates=fragment=>events.filter(e=>e.title.includes(fragment)).map(e=>e.date);
 if(year===2048||year===2049){
   const date=year===2048?"2048-02-13":"2049-03-03",title="फाल्गुन अमावस्या";
   assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
     [[date,"फाल्गुन कृष्ण अमावस्या",""]]);
   const row=result.calculation.automatic.records.find(e=>e.contentKey===title),ev=JSON.parse(row.calculationEvidence);
   assert.equal(ev.selectionBasis,"named-amavasya-sole-day-without-sunrise-calendar");
   assert.equal(ev.calendarLabelOnly,true);
   assert.equal(events.filter(e=>e.date===date&&e.title==="दर्श अमावस्या").length,1);
 }

 if(year===2049){
   const title="मासिक शिवरात्रि",date="2049-02-01";
   const cards=events.filter(e=>e.title===title&&e.hinduTithi==="माघ कृष्ण चतुर्दशी");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
   const row=result.calculation.automatic.records.find(e=>e.occurrenceId==="masik-shivaratri-nishita::28::2049-01-31");
   assert.equal(row.date,date);
   const evidence=JSON.parse(row.calculationEvidence);
   assert.equal(evidence.selectionBasis,"nirnayasindhu-monthly-local-sole-later-pradosha");
   assert.equal(evidence.sourcePrecedence.calendarLabelOnly,true);
   assert.equal(evidence.sourcePrecedence.nightTithiWindow,undefined);
 }
 if(year===2045||year===2046){
   const [date,title,ruleId,evidence]=year===2045?
     ["2045-11-23","देव दीपावली","dev-deepawali-pradosha-date","dev-deepawali-pithoragarh-greater-first-pradosha-calendar-only"]:
     ["2046-10-30","गोवर्धन पूजा / अन्नकूट","govardhan-kartika-pratipada","govardhan-pithoragarh-late-onset-nine-local-muhurtas"];
   assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
   assert.equal(result.calculation.automatic.records.find(e=>e.ruleId===ruleId).calculationEvidence,evidence);
 }
 if(year===2045){
   assert.deepEqual(events.filter(e=>e.title==="नरक चतुर्दशी / रूप चौदस").map(e=>[e.date,e.muhurtaRule]),[["2045-11-08",""]]);
   assert.equal(result.calculation.automatic.records.find(e=>e.ruleId==="narak-chaturdashi-abhyanga-date").calculationEvidence,
     "narak-pithoragarh-arunodaya-before-moonrise-calendar-only");
 }
 const skippedDevi={
   2044:[["गुप्त नवरात्र तृतीया चन्द्रघंटा","2044-06-27"],["नवरात्रि चतुर्थ कूष्माण्डा","2044-04-01"]],
   2045:[["गुप्त नवरात्र तृतीया चन्द्रघंटा","2045-07-16"]],
 }[year]??[];
 for(const [key,date] of skippedDevi){
   const row=result.calculation.automatic.records.find(e=>e.contentKey===key);
   assert.equal(row.date,date);
   assert.equal(row.calculationEvidence,"navratri-skipped-ordinary-worship-full-madhyahna");
 }
 if(year===2042||year===2043){
   const date=year===2042?"2042-03-27":"2043-04-15",key="नवरात्रि सप्तम कालरात्रि महासप्तमी";
   const row=result.calculation.automatic.records.find(e=>e.contentKey===key);
   assert.equal(row.date,date);
   assert.equal(row.calculationEvidence,"chaitra-saptami-skipped-pithoragarh-kalaratri-calendar");
   assert.deepEqual(events.filter(e=>e.title==="नवरात्रि सप्तम - कालरात्रि (महासप्तमी)").map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
   const ashtami=year===2042?"2042-03-28":"2043-04-16",sharad=year===2042?"2042-10-22":"2043-10-11";
   assert.deepEqual(events.filter(e=>e.title==="चैत्र नवरात्र महाष्टमी — माँ महागौरी").map(e=>[e.date,e.muhurtaRule]),[[ashtami,""]]);
   assert.equal(events.filter(e=>e.date===ashtami&&e.title==="मासिक दुर्गाष्टमी").length,0);
   for(const title of ["यमुना छठ / यमुना जयंती","नवरात्रि षष्ठ - कात्यायनी"])
     assert.equal(events.filter(e=>e.date===date&&e.title===title).length,1);
   assert.equal(events.filter(e=>e.date===sharad&&e.title==="शारदीय नवरात्र महाष्टमी — माँ महागौरी").length,1);
 }
 const repeatedDevi={
   2041:["गुप्त नवरात्र सप्तमी कालरात्रि","2041-07-05"],
   2042:["गुप्त नवरात्र अष्टमी महागौरी","2042-06-25"],
   2050:["शारदीय नवरात्र तृतीया माँ चन्द्रघंटा","2050-10-18"],
 }[year];
 if(repeatedDevi){
   const [key,date]=repeatedDevi,row=result.calculation.automatic.records.find(e=>e.contentKey===key);
   assert.equal(row.date,date);
   assert.equal(row.calculationEvidence,"navratri-first-full-worship-day-short-morning-tail");
 }
 const autumn=[
   ["अहोई अष्टमी", {2041:"10-16",2042:"11-04",2043:"10-25",2044:"10-13",2045:"11-02",2046:"10-22",2047:"10-12",2048:"10-29",2049:"10-18",2050:"11-06"}[year]],
   ["जीवित्पुत्रिका व्रत (जितिया)", {2041:"09-17",2042:"10-06",2043:"09-26",2044:"09-15",2045:"10-04",2046:"09-23",2047:"09-12",2048:"09-30",2049:"09-19",2050:"10-08"}[year]],
   ["हलषष्ठी (हरछठ)", {2041:"08-17",2042:"09-05",2043:"08-26",2044:"08-14",2045:"09-02",2046:"08-23",2047:"08-11",2048:"08-29",2049:"08-18",2050:"08-08"}[year]],
 ];
 for(const [title,md] of autumn)
   assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.muhurtaRule]),md?[[year+"-"+md,""]]:[]);
 if(year===2043||year===2047){
   const date=year===2043?"2043-02-01":"2047-04-16";
   const card=events.find(e=>e.title==="मासिक कालाष्टमी"&&e.date===date);
   assert.ok(card);
   assert.equal(card.muhurtaRule,"kalashtami-calendar-only");
 }
 if(year===2044)
   assert.deepEqual(events.filter(e=>e.title==="श्री वामनावतार भगवान का प्राकट्य").map(e=>[e.date,e.muhurtaRule]),[["2044-09-04",""]]);
 if(year===2045)
   assert.deepEqual(events.filter(e=>e.title==="गोस्वामी तुलसीदास जयंती").map(e=>[e.date,e.muhurtaRule]),[["2045-08-18",""]]);
 if(year===2046||year===2047){
   const date=year===2046?"2046-02-10":"2047-01-29";
   assert.deepEqual(events.filter(e=>e.title==="गौरी गणेश चतुर्थी / गणेश जयंती").map(e=>e.date),[date]);
   const row=result.calculation.automatic.records.find(e=>e.contentKey==="गौरी गणेश चतुर्थी गणेश जयंती");
   assert.equal(JSON.parse(row.calculationEvidence).selectionBasis,"magha-ganesh-jayanti-full-over-partial-madhyahna");
 }
 if(year===2042)assert.deepEqual(events.filter(e=>e.title==="वरलक्ष्मी व्रत").map(e=>e.date),["2042-08-29"]);
 const rites={
   2043:["2043-12-06","विवाह पंचमी","मार्गशीर्ष शुक्ल पंचमी","vivaha-local-complete-first-panchami"],
   2044:["2044-11-24","विवाह पंचमी","मार्गशीर्ष शुक्ल पंचमी","vivaha-local-complete-first-panchami"],
   2047:["2047-04-01","यमुना छठ / यमुना जयंती","चैत्र शुक्ल षष्ठी","yamuna-local-complete-first-morning"],
 }[year];
 if(rites){
   const [date,title,tithi,basis]=rites;
   assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[[date,tithi,""]]);
   assert.equal(result.calculation.automatic.records.find(e=>e.contentKey===title.replace(" / "," ")).calculationEvidence,basis);
 }

 if(year===2046||year===2047){
   const day=year===2046?"2046-10-15":"2047-10-04",title="कार्तिक मास प्रारंभ";
   assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
     [[day,"कार्तिक कृष्ण प्रतिपदा",""]]);
   assert.equal(result.calculation.automatic.records.find(e=>e.contentKey===title).calculationEvidence,
     "purnimanta-kartika-first-complete-pratipada-sunrise");
 }

 const bhishma={
   2042:["2042-01-28","भीष्म तर्पण","pithoragarh-bhishma-tarpana-no-udaya-calendar-only"],
   2043:["2043-02-16","भीष्माष्टमी एवं भीष्म तर्पण","pithoragarh-bhishma-same-day-madhyahna-calendar-only"],
   2044:["2044-02-06","भीष्म तर्पण","pithoragarh-bhishma-tarpana-no-udaya-calendar-only"],
   2046:["2046-02-14","भीष्माष्टमी एवं भीष्म तर्पण","pithoragarh-bhishma-same-day-madhyahna-calendar-only"]
 }[year];
 if(bhishma){
   const [date,title,basis]=bhishma;
   assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
     [[date,"माघ शुक्ल अष्टमी",""]]);
   assert.equal(result.calculation.automatic.records.find(e=>e.contentKey===title).calculationEvidence,basis);
   if(title==="भीष्म तर्पण")assert.deepEqual(dates("भीष्माष्टमी श्राद्ध"),[date]);
 }

 if(year===2042){
   const title="धनतेरस / धन्वन्तरि जयंती",card=events.filter(e=>e.title===title);
   assert.deepEqual(card.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[
     ["2042-11-10","कार्तिक कृष्ण त्रयोदशी","dhanteras-muhurta"]
   ]);
   const row=result.calculation.automatic.records.find(e=>e.ruleId==="dhanteras-pradosha-date");
   assert.equal(row.calculationEvidence,"dhanteras-dual-pradosha-later-complete");
   assert.deepEqual(events.filter(e=>e.title==="काली चौदस").map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
     [["2042-11-11","कार्तिक कृष्ण चतुर्दशी",""]]);
   assert.equal(result.calculation.automatic.records.find(e=>e.ruleId==="kali-chaudas-nishita-date").calculationEvidence,
     "kali-chaudas-pithoragarh-single-sunrise-two-nights-calendar-only");
 }

 const govatsa={2042:"11-08",2043:"10-29",2049:"10-23"}[year];
 if(govatsa){
   const card=events.filter(e=>e.title==="गोवत्स द्वादशी व्रत");
   assert.deepEqual(card.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
     [[year+"-"+govatsa,"कार्तिक कृष्ण द्वादशी","govatsa-dwadashi-calendar-only"]]);
   const record=result.calculation.automatic.records.find(e=>e.ruleId==="govatsa-dwadashi-pradosh-kala");
   assert.equal(record.calculationEvidence,"govatsa-pithoragarh-full-pradosha-date-only");
 }

 const vasant={2044:"02-04",2047:"01-31",2048:"01-20"}[year];
 if(vasant){
   const card=events.filter(e=>e.title==="वसंत पंचमी / श्री पंचमी / सरस्वती पूजन");
   assert.deepEqual(card.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
     [[year+"-"+vasant,"माघ शुक्ल पंचमी","vasant-panchami-calendar-only"]]);
   const record=result.calculation.automatic.records.find(e=>e.ruleId==="vasant-panchami-purvahna-date");
   assert.equal(record.calculationEvidence,"vasant-saraswati-later-dominant-pithoragarh-date-only");
 }
 const kalkiExpected={2041:"08-03",2042:"08-21",2043:"08-10",2044:"07-29",2045:"08-17",2046:"08-07",
   2047:"07-28",2048:"08-15",2049:"08-04",2050:"07-24"}[year];
 const kalki=events.filter(e=>e.title==="श्री कल्कि अवतार जयंती");
 assert.deepEqual(kalki.map(e=>[e.date,e.hinduTithi,e.muhurtaRule??""]),
   kalkiExpected?[[year+"-"+kalkiExpected,"श्रावण शुक्ल षष्ठी",""]]:[]);
 const calc=result.calculation.automatic.records.find(e=>e.ruleId==="kalki-regular-shravana-sayahna-date");
 assert.equal(calc?.calculationStatus,kalkiExpected?"selected":"unresolved");
 assert.equal(calc?.calculationEvidence,year===2041?"dharmasindhu-kalki-full-later-sayahna-paraviddha":"dharmasindhu-kalki-unique-regular-sayahna");

 if([2041,2045,2049].includes(year)){
   const cards=events.filter(e=>e.title==="कर्क संक्रान्ति");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[[year+"-07-16","karka-sankranti-calendar-only"]]);
   const row=result.calculation.automatic.records.find(e=>e.contentKey==="कर्क संक्रान्ति");
   const evidence=JSON.parse(row.calculationEvidence);
   assert.equal(evidence.ritualDate,null);
   assert.deepEqual(evidence.windows,[]);
 }
 if(year===2041){
   const cards=events.filter(e=>e.title==="नाग पंचमी");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule??""]),[["2041-08-02",""]]);
 }
 if(year===2041||year===2042){
   const expected=year===2041?"2041-04-10":"2042-03-30";
   const siddhi=events.filter(e=>e.title==="चैत्र नवरात्र नवमी - सिद्धिदात्री पूजन");
   assert.deepEqual(siddhi.map(e=>[e.date,e.muhurtaRule]),[[year===2041?"2041-04-09":"2042-03-29",""]]);
   const card=events.filter(e=>e.title==="चैत्र नवरात्र पारण");
   assert.deepEqual(card.map(e=>[e.date,e.muhurtaRule]),[[expected,"navratri-parana"]]);
   const record=result.calculation.automatic.records.find(e=>e.ruleId==="chaitra-navratri-dashami-parana");
   assert.equal(record.calculationEvidence,"chaitra-repeated-navami-second-morning-dashami");
 }
 if(year===2041||year===2043){
   const festival=events.filter(e=>e.title==="कोजागरी पूर्णिमा / शरद पूर्णिमा");
   const fast=events.filter(e=>e.title==="आश्विन पूर्णिमा व्रत");
   assert.deepEqual(festival.map(e=>[e.date,e.muhurtaRule??""]),[[year===2041?"2041-10-09":"2043-10-17",""]]);
   assert.doesNotMatch(festival[0].description,/निशीथ काल में करें/);
   const found=result.calculation.automatic.records.find(e=>e.ruleId==="kojagara-pradosha-nishita-date");
   assert.equal(found.calculationEvidence,year===2041?"kojagara-sole-full-pradosha-no-competing-nishitha":"dharmasindhu-kojagara-unique-complete-nishitha");
   assert.deepEqual(fast.map(e=>e.date),[year===2041?"2041-10-09":"2043-10-18"]);
 }
 if(year===2041||year===2046){
   const cards=events.filter(e=>e.title==="गोपाष्टमी");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[[year===2041?"2041-11-01":"2046-11-05",""]]);
   const row=result.calculation.automatic.records.find(r=>r.contentKey==="गोपाष्टमी");
   assert.equal(row.calculationEvidence,year===2041?"gopashtami-skipped-sunrise-daylight":"gopashtami-full-first-day-short-tail");
 }
 if(year===2042){
   assert.deepEqual(dates("श्रावण सोमवार"),["2042-07-07","2042-07-14","2042-08-18","2042-08-25"]);
   assert.deepEqual(dates("मंगला गौरी व्रत"),["2042-07-08","2042-07-15","2042-08-19","2042-08-26"]);
 }
 if(year===2048)assert.deepEqual(dates("चैत्र नवरात्रि प्रारंभ"),["2048-04-14"]);
 const starts={
   2041:["चैत्र नवरात्रि प्रारंभ","2041-04-01"],
   2043:["शारदीय नवरात्र प्रारम्भ","2043-10-04"],
   2045:["शारदीय नवरात्र प्रारम्भ","2045-10-11"],
   2046:["माघ गुप्त नवरात्र प्रारम्भ","2046-02-06"],
   2050:["चैत्र नवरात्रि प्रारंभ","2050-03-23"]
 };
 if(starts[year]){
   const [name,date]=starts[year];
   assert.deepEqual(events.filter(e=>e.title===name).map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
 }
 if(year===2046||year===2050){
   const card=events.filter(e=>e.title==="दीपावली / लक्ष्मी पूजन");
   assert.deepEqual(card.map(e=>[e.date,e.muhurtaRule]),[year===2046?["2046-10-29",""]:["2050-11-14","diwali-lakshmi-puja"]]);
   const src=result.calculation.automatic.records.find(r=>r.ruleId==="diwali-lakshmi-pradosha-date");
   assert.equal(src.calculationEvidence,year===2046?"diwali-local-no-pradosha-calendar-only":"diwali-dual-pradosha-later-longer");
 }
 if(year===2043){
   const cards=events.filter(e=>e.title==="नाग पंचमी");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule??""]),[["2043-08-09",""]]);
   const row=result.calculation.automatic.records.find(e=>e.contentKey==="नाग पंचमी");
   assert.equal(row.calculationEvidence,"dharmasindhu-nag-first-short-vedha-later-short-tail");
 }
 if(year===2043||year===2044){
   const cards=events.filter(e=>e.title==="गंगा दशहरा");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule??""]),[[year===2043?"2043-06-17":"2044-06-05",""]]);
 }
 if(year===2043||year===2050){
   const holika=events.find(e=>e.title==="होलिका-दहन");
   assert.equal(holika?.date,year===2043?"2043-03-25":"2050-03-08");
   assert.equal(holika.muhurtaRule,year===2043?"":"holika-dahan-pradosh");
   assert.deepEqual(dates("धुलण्डी"),[year===2043?"2043-03-26":"2050-03-09"]);
 }
 if(year===2050){
   const vamana=events.filter(e=>e.title==="श्री वामनावतार भगवान का प्राकट्य");
   assert.deepEqual(vamana.map(e=>[e.date,e.muhurtaRule]),[["2050-09-27",""]]);
   const v=result.calculation.automatic.records.find(e=>e.ruleId==="vamana-jayanti-madhyahna-review");
   assert.equal(v.calculationEvidence,"tithyarka-vamana-neither-madhyahna-unique-earlier-shravana");
   const varaha=events.filter(e=>e.title==="वराह अवतार जयंती");
   assert.deepEqual(varaha.map(e=>[e.date,e.muhurtaRule??""]),[["2050-09-19",""]]);
   const varahaRecord=result.calculation.automatic.records.find(r=>r.contentKey==="वराह अवतार जयंती");
   assert.equal(varahaRecord.calculationEvidence,"varaha-full-later-aparahna-over-earlier-partial");
   const titles=["अनंत चतुर्दशी","श्रीगणेश विसर्जन"];
   for(const title of titles){
     const rows=events.filter(e=>e.title===title);
     assert.deepEqual(rows.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),[["2050-09-29","भाद्रपद शुक्ल चतुर्दशी",""]]);
   }
   const row=result.calculation.automatic.records.find(r=>r.contentKey===titles[0]);
   assert.equal(row.calculationEvidence,"dharmasindhu-regular-skipped-sunrise-madhyahna");
 }
 if(year===2048||year===2049){
   assert.deepEqual(dates("श्रीकृष्ण जन्माष्टमी, श्री कृष्ण जयंती"),[year===2048?"2048-08-31":"2049-08-20"]);
   assert.deepEqual(dates("दही हांडी"),[year===2048?"2048-09-01":"2049-08-21"]);
 }
});

test("ordinary skipped Navratri worship uses the local dawn rather than the default date",async()=>{
 const {reviewAnnualNavratri}=await import("../scripts/annual-navratri-evidence.mjs");
 const {sampleFestivalPanchangDays}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const varanasi={name:"Varanasi",latitude:25.31668,longitude:83.01041,elevation:86};
 const y=2045,start=(Date.UTC(y,6,16)-Date.UTC(y,0,1))/86400000-8;
 const get=location=>reviewAnnualNavratri(sampleFestivalPanchangDays(y,location,start,19),{location})
   .find(r=>r.month==="आषाढ़"&&r.monthKind==="regular"&&r.index===2);
 assert.deepEqual(get(pith).sunriseDates,[]);
 assert.equal(get(pith).deviWorshipException?.date,"2045-07-16");
 assert.deepEqual(get(varanasi).sunriseDates,["2045-07-17"]);
 assert.equal(get(varanasi).deviWorshipException,undefined);
});

test("2042–2043 Chaitra Saptami uses local daylight in the extension only",{timeout:150000},async()=>{
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const sample=annualFestivalPanchangSampler(astronomy);
 const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url)));
 const title="नवरात्रि सप्तम - कालरात्रि (महासप्तमी)";
 const locations={
   Varanasi:{latitude:25.31668,longitude:83.01041,elevation:86},
   Guwahati:{latitude:26.1844,longitude:91.7458,elevation:59}
 };
 for(const [name,year,date] of [
   ["Varanasi",2042,"2042-03-27"],
   ["Varanasi",2043,"2043-04-15"],
   ["Guwahati",2042,"2042-03-28"]
 ]){
   const location={name,...locations[name],timezone:"Asia/Kolkata"};
   const {annualReview:annual}=await generateYear(year,{location,includeLegacyCatalogue:false,
     includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang:sample});
   const previous=generateAnnualPanchangBoundary(year-1,location,"end",DIRECT_FESTIVAL_BOUNDARY_DAYS,sample);
   const next=generateAnnualPanchangBoundary(year+1,location,"start",DIRECT_FESTIVAL_BOUNDARY_DAYS+1,sample);
   const result=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
   const release=buildPartialRelease(result,year,name);
   assert.deepEqual(release.events.filter(e=>e.title===title).map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
   const row=result.calculation.automatic.records.find(e=>e.contentKey==="नवरात्रि सप्तम कालरात्रि महासप्तमी");
   assert.equal(row.calculationEvidence,name==="Varanasi"?
     "chaitra-saptami-skipped-pithoragarh-kalaratri-calendar":"navratri-unique-regular-sunrise");
 }
});

test("local Chaitra Navratri starts keep date separate from Ghatasthapana",{timeout:150000},async()=>{
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const sample=annualFestivalPanchangSampler(astronomy);
 const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url)));
 const location={name:"Varanasi",latitude:25.31668,longitude:83.01041,elevation:86,timezone:"Asia/Kolkata"};
 for(const [year,date] of [[2041,"2041-04-01"],[2050,"2050-03-23"]]){
   const {annualReview:annual}=await generateYear(year,{location,includeLegacyCatalogue:false,
     includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang:sample});
   const previous=generateAnnualPanchangBoundary(year-1,location,"end",DIRECT_FESTIVAL_BOUNDARY_DAYS,sample);
   const next=generateAnnualPanchangBoundary(year+1,location,"start",DIRECT_FESTIVAL_BOUNDARY_DAYS+1,sample);
   const result=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
   const cards=buildPartialRelease(result,year,location.name).events.filter(e=>e.title==="चैत्र नवरात्रि प्रारंभ");
   assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
   const row=result.calculation.automatic.records.find(e=>e.contentKey==="चैत्र नवरात्रि प्रारंभ");
   assert.equal(row.calculationEvidence,"chaitra-skipped-pratipada-daylight-calendar-only");
 }
});

test("Sharad Navratri can publish the local date without an unsupported Ghata clock",{timeout:150000},async()=>{
 const astronomy=createRequire(import.meta.url)("astronomy-engine"),sample=annualFestivalPanchangSampler(astronomy);
 const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url)));
 const locations={Varanasi:{latitude:25.31668,longitude:83.01041,elevation:86},
   Mumbai:{latitude:19.07283,longitude:72.88261,elevation:8}};
 for(const [name,year,date,clock] of [["Varanasi",2043,"2043-10-04",""],["Mumbai",2045,"2045-10-11",""],
                                     ["Mumbai",2046,"2046-09-30","ghata-sthapana"]]){
  const location={name,...locations[name],timezone:"Asia/Kolkata"};
  const {annualReview:annual}=await generateYear(year,{location,includeLegacyCatalogue:false,
    includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang:sample});
  const previous=generateAnnualPanchangBoundary(year-1,location,"end",DIRECT_FESTIVAL_BOUNDARY_DAYS,sample);
  const next=generateAnnualPanchangBoundary(year+1,location,"start",DIRECT_FESTIVAL_BOUNDARY_DAYS+1,sample);
  const scope=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
  const events=buildPartialRelease(scope,year,name).events.filter(e=>e.title==="शारदीय नवरात्र प्रारम्भ");
  assert.deepEqual(events.map(e=>[e.date,e.muhurtaRule]),[[date,clock]]);
 }
});
