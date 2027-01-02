import test from "node:test";
import assert from "node:assert/strict";
import {annaprashanaMoonLagnaWitnessScreen,annaprashanaNaradaTimeWitnessScreen,vidyarambhaNishithaWindow,vidyarambhaVasishthaAdjacentDayWitnessScreen} from "../muhurta-ceremony-screens.mjs";
import {PUBLIC_MUHURTA_ACTIVITIES} from "../shubh-muhurta-categories.mjs";
import {ceremonyScreen,khataCorner,khataCornerForSource,khataCornerSourceIds,ceremonyScreenIds,shilanyasaScreen,shilanyasaScreenIds,mandavyaNakshatraScreen,mandavyaNakshatraActivityIds,vidyarambhaNrisimhaHouseScreen,vidyarambhaNakshatraSourceIds,vidyarambhaNakshatraWitnessScreen,vidyarambhaAnadhyayaTithiSourceIds,vidyarambhaAnadhyayaTithiWitnessScreen,vidyarambhaPradoshaWitnessScreen,vidyarambhaAshtakaWitnessScreen,vidyarambhaPaksiniSankrantiWitnessScreen,vidyarambhaOrdinaryNightSankrantiWitnessScreen,vidyarambhaTrimuhurtaWitnessScreen} from "../muhurta-ceremony-screens.mjs";
test("source-specific khata: 36 solar sign/activity pairs for each of two witnesses",()=>{
 assert.deepEqual(khataCornerSourceIds,["muhurtraj-p195","piyushadhara-mc12-19"]);
 // Independent expected table by printed source sign groups:
 // activity, solar signs, Rahu face, opposite corner, fourth empty corner.
 const rows=[
  ["house",[5,6,7],"NE","SW","SE"],["house",[8,9,10],"NW","SE","NE"],
  ["house",[11,12,1],"SW","NE","NW"],["house",[2,3,4],"SE","NW","SW"],
  ["temple",[12,1,2],"NE","SW","SE"],["temple",[3,4,5],"NW","SE","NE"],
  ["temple",[6,7,8],"SW","NE","NW"],["temple",[9,10,11],"SE","NW","SW"],
  ["reservoir",[10,11,12],"NE","SW","SE"],["reservoir",[1,2,3],"NW","SE","NE"],
  ["reservoir",[4,5,6],"SW","NE","NW"],["reservoir",[7,8,9],"SE","NW","SW"]
 ];
 const covered=new Set();
 for(const [activity,signs,face,opposite,fourth] of rows)for(const sunRashi of signs){
  const input={activity,sunRashi};
  covered.add(activity+":"+sunRashi);
  const m=khataCornerForSource("muhurtraj-p195",input),p=khataCornerForSource("piyushadhara-mc12-19",input);
  assert.equal(m.rahuMukha,face);assert.equal(p.rahuMukha,face);
  assert.equal(m.khataCorner,opposite);assert.equal(p.khataCorner,fourth);
  assert.notEqual(m.khataCorner,p.khataCorner);
  for(const [id,r] of [[khataCornerSourceIds[0],m],[khataCornerSourceIds[1],p]]){
   assert.equal(r.activity,activity);
   assert.equal(r.sourceProfile,id);assert.equal(r.scope,"ritual-first-excavation-corner-only");
   assert.equal(r.evidenceStatus,"corroborated-text");
   assert.equal(Object.hasOwn(r,"status"),false);
  }
  assert.ok(m.source.includes("Muhurtraj p.195"));assert.ok(p.source.includes("Piyushadhara p.431"));
  assert.deepEqual(khataCorner(input),{activity,rahuMukha:face,khataCorner:opposite,source:m.source});
 }
 assert.equal(covered.size,36);
});
test("khata source selection is explicit; malformed signs, activities and IDs fail closed",()=>{
 const input={activity:"house",sunRashi:5};
 for(const id of [undefined,null,"","unknown","toString","__proto__",0,["muhurtraj-p195"]])
  assert.throws(()=>khataCornerForSource(id,input),RangeError);
 for(const id of khataCornerSourceIds){
  assert.throws(()=>khataCornerForSource(id),RangeError);
  for(const sunRashi of [undefined,null,0,13,-1,1.5,"5",NaN,Infinity])
   assert.throws(()=>khataCornerForSource(id,{...input,sunRashi}),RangeError);
  for(const activity of [undefined,null,"","unknown","__proto__","toString",["house"]])
   assert.throws(()=>khataCornerForSource(id,{...input,activity}),RangeError);
  assert.ok(!ceremonyScreenIds.includes(id));
  assert.throws(()=>ceremonyScreen(id,{}),RangeError);
 }
 assert.throws(()=>khataCorner({activity:"house",sunRashi:0}),RangeError);
});
test("no partial screen can certify a muhurta, missing inputs visible",()=>{
 for(const id of ceremonyScreenIds){
  const r=ceremonyScreen(id,{});assert.equal(r.status,"incomplete");assert.ok(r.pending.length);assert.ok(r.missing.length);
 }
 assert.throws(()=>ceremonyScreen("unknown",{}));
});
test("MC 5.37 accepts four Chara lagnas and five benefic-lord non-Chara lagnas",()=>{
 assert.equal(ceremonyScreen("namakarana",{tithi:1,weekday:1,nakshatra:21}).failed.length,0);
 const base={tithi:1,weekday:1,nakshatra:0,ayana:"U",lagna:2};
 const complete=ceremonyScreen("akshararambha",base);
 assert.deepEqual(complete.failed,[]);
 assert.deepEqual(complete.missing,[]);
 assert.ok(complete.pending.includes("fifth-year"));
 assert.equal(complete.status,"incomplete");
 for(let lagna=1;lagna<=12;lagna++){
  const failed=ceremonyScreen("akshararambha",{...base,lagna}).failed.includes("lagna");
  assert.equal(failed,![1,2,3,4,6,7,9,10,12].includes(lagna),`lagna ${lagna}`);
 }
});

test("akshararambha tithis are exact and apply in both pakshas",()=>{
 const allowed=[2,3,5,6,10,11,12];
 for(let tithi=0;tithi<30;tithi++){
  const phase=tithi%15+1;
  const failed=ceremonyScreen("akshararambha",{weekday:1,nakshatra:0,lagna:2,ayana:"U",tithi}).failed.includes("tithi");
  assert.equal(failed,!allowed.includes(phase),`tithi index ${tithi}, phase ${phase}`);
 }
});

test("akshararambha weekday, nakshatra and ayana sets are exhaustive",()=>{
 const base={tithi:1,lagna:2,ayana:"U"};
 const allowedWeekdays=[1,3,4,5],allowedStars=[0,5,6,7,12,13,14,16,21,26];
 for(let weekday=0;weekday<=6;weekday++){
  const failed=ceremonyScreen("akshararambha",{...base,weekday,nakshatra:0}).failed.includes("weekday");
  assert.equal(failed,!allowedWeekdays.includes(weekday),`weekday ${weekday}`);
 }
 for(let nakshatra=0;nakshatra<=26;nakshatra++){
  const failed=ceremonyScreen("akshararambha",{...base,weekday:1,nakshatra}).failed.includes("nakshatra");
  assert.equal(failed,!allowedStars.includes(nakshatra),`nakshatra ${nakshatra}`);
 }
 assert.equal(ceremonyScreen("akshararambha",{...base,weekday:1,nakshatra:0,ayana:"U"}).failed.includes("ayana"),false);
 assert.equal(ceremonyScreen("akshararambha",{...base,weekday:1,nakshatra:0,ayana:"D"}).failed.includes("ayana"),true);
});
test("annaprashana tithi exclusions follow rikta, nanda, ashtami and amavasya without adding Dwadashi",()=>{
 const a={weekday:1,nakshatra:3,lagna:2};
 const prohibitedPhases=[1,4,6,8,9,11,12,14];
 for(let tithi=0;tithi<30;tithi++){
  const phase=tithi%15+1;
  const expected=prohibitedPhases.includes(phase)||(tithi===29);
  assert.equal(ceremonyScreen("annaprashana",{...a,tithi}).failed.includes("tithi"),expected,"tithi index "+tithi);
 }
 // Purnima is not Darsha; Piyushadhara p.178 explicitly excludes Dwadashi in both pakshas.
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:14}).failed.includes("tithi"),false);
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:11}).failed.includes("tithi"),true);
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:26}).failed.includes("tithi"),true);
});
test("Griha Pravesha types are not accepted by the generic ceremony screen",()=>{
 assert.throws(()=>ceremonyScreen("grihapraveshaNew",{}));
 assert.throws(()=>ceremonyScreen("grihapraveshaRestored",{}));
 assert.ok(ceremonyScreen("devapratishtha",{tithi:1,weekday:2,ayana:"U"}).failed.includes("weekday"));
});

test("Vidyarambha keeps its source-backed tithi and weekday core but never certifies without variant evidence",()=>{
 const allowedTithis=[2,3,5,6,10,11,12],allowedWeekdays=[0,3,4,5];
 const base={nakshatra:0,lagna:2,ayana:"U"};
 for(let tithi=0;tithi<30;tithi++){
  const result=ceremonyScreen("vidyarambha",{...base,tithi,weekday:4});
  assert.equal(result.failed.includes("tithi"),!allowedTithis.includes(tithi%15+1),`tithi index ${tithi}`);
 }
 for(let weekday=0;weekday<=6;weekday++){
  const result=ceremonyScreen("vidyarambha",{...base,tithi:1,weekday});
  assert.equal(result.failed.includes("weekday"),!allowedWeekdays.includes(weekday),`weekday ${weekday}`);
 }
 const result=ceremonyScreen("vidyarambha",{...base,tithi:1,weekday:4});
 assert.equal(result.status,"incomplete");
 assert.deepEqual(result.missing,["nakshatra-selection-policy","anadhyaya-date-calendar","planetary-house-computation-and-priority"]);
 assert.ok(result.pending.includes("nakshatra-variant-collation"));
 assert.ok(result.pending.includes("anadhyaya-nitya-naimittika-date-mapping"));
 assert.ok(result.pending.includes("dhanurvidya-independent-profile"));
 // Four source witnesses are returned independently, never as a merged list.
 assert.deepEqual(result.nakshatraWitnesses.map(x=>x.authority),["Shripati","Maheshvara","Vishvaprakasha","Vasishtha"]);
 assert.ok(result.nakshatraWitnesses.every(x=>x.text.length>20));
 assert.equal(result.planetaryHouseWitnesses.length,4);
 assert.equal(result.tithiWitnesses.length,1);
 assert.equal(result.weekdayWitnesses.length,1);
 assert.deepEqual(result.weekdayWitnesses[0].weekdays,[0,3,4,5]);
 assert.deepEqual(result.weekdayWitnesses[0].weekdayNames,["रविवार","बुधवार","गुरुवार","शुक्रवार"]);
 assert.ok(result.weekdayWitnesses[0].editorialFootnote.includes("सूर्यगुरुबुधशुक्रवाराणां"));
 assert.deepEqual(result.tithiWitnesses[0].rootDerived,[2,3,5,6,10,11,12]);
 assert.ok(result.tithiWitnesses[0].commentaryText.includes("षष्ठीपंचमीतृतीयैकादशीद्वितीयानामन्यतमातिथावधीतिः"));
 assert.ok(result.tithiWitnesses[0].scope.includes("द्वादशी"));
 assert.ok(result.tithiWitnesses[0].editorialFootnote.includes("दशमी"));
 assert.ok(result.tithiWitnesses[0].previousVerseTithiGloss.includes("अर्को द्वादशी"));
 assert.ok(result.tithiWitnesses[0].previousVerseTithiGloss.includes("दिक् दशमी"));

 assert.ok(result.planetaryHouseWitnesses.some(x=>x.authority.includes("Nrisimha")));
 assert.ok(result.planetaryHouseWitnesses[1].commentary.includes("अक्षरग्रहणं विद्योपलक्षणम्"));
 const houseRules=result.planetaryHouseWitnesses.find(x=>Array.isArray(x.houseRules)).houseRules;
 assert.deepEqual(houseRules[0].houses,[8]);
 assert.deepEqual(houseRules[1].houses,[3,6,10]);
 assert.deepEqual(houseRules[3].houses,[11],"the separate labha verse praises all planets in the eleventh house");
 assert.deepEqual(houseRules[2].houses,[1,2,3,4,5,7,9,10]);
 assert.deepEqual(houseRules[3].houses,[11]);
 assert.ok(result.planetaryHouseWitnesses.find(x=>x.notSpecified).notSpecified.includes("planetary-aspect"));
 assert.equal(result.anadhyayaWitnesses.length,15);
 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("दक्षिणायनगतानामनध्यायत्वं")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.scope.includes("प्रदोष-सद्भाव")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.scope.includes("Naimittika")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("सामान्यतः सर्वासामप्यनध्यायतिथीनां")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("भूतादित्रितयाष्टमि संक्रमणं")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("मन्वाद्यास्त्रितिथी मधौ")));
 const manvadiWitness=result.anadhyayaWitnesses.find(x=>x.authority.includes("Muhurtachintamani 1.57"));
 assert.ok(manvadiWitness);
 assert.ok(manvadiWitness.scope.includes("14 मन्वादि तिथियाँ"));
 assert.ok(manvadiWitness.scope.includes("चार युगादि अलग"));
 const manvadi=result.anadhyayaDateEvidence.find(x=>x.kind==="manvadi");
 assert.deepEqual(manvadi.scopeExceptions.map(x=>x.month),["chaitra"]);
 assert.ok(manvadi.scopeExceptions.every(x=>x.scope.includes("व्रतबन्ध-विषयत्व")));
 const yugadiEvidence=result.anadhyayaDateEvidence.find(x=>x.kind==="yugadi");
 assert.deepEqual(yugadiEvidence.scopeExceptions.map(x=>x.month),["vaishakha"]);
 assert.ok(yugadiEvidence.monthConventionNotes[0].includes("शुक्लादिमासाभिप्रायेण"));

 assert.ok(manvadiWitness.text.includes("मन्वाद्यास्त्रितिथी मधौ"));

 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("चातुर्मास्यद्वितीयासु")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("सप्तम्यादिदिनत्रयम्")));
 assert.ok(result.anadhyayaWitnesses.some(x=>x.text.includes("विहितानध्यायव्यतिरिक्त")));
 
 assert.ok(result.anadhyayaWitnesses.some(x=>x.authority.includes("Nirnaya Sindhu")&&x.text.includes("पूर्वेद्युस्तस्य चैवापरेहनि")));
 assert.equal(result.textualVariants.length,4);
 assert.deepEqual(result.sectionWitnesses.map(x=>x.heading),["अथ विद्यारम्भः","अथ धनुर्विद्या"]);
 assert.ok(result.sectionWitnesses[0].scope.includes("इसी विद्यारम्भ-शीर्षक"));
 assert.ok(result.sectionWitnesses[1].scope.includes("पृथक् शीर्षक"));
 assert.equal(result.nirnayaSindhuVidyarambhaWitnesses.length,4);
 assert.ok(result.nirnayaSindhuVidyarambhaWitnesses[0].text.includes("स्वक्रितिं"));
 assert.ok(result.nirnayaSindhuVidyarambhaWitnesses[1].text.includes("अनध्यायान्विना"));
 assert.ok(result.nirnayaSindhuVidyarambhaWitnesses[2].printedVariants.includes("राशौ"));
 assert.ok(result.nirnayaSindhuVidyarambhaWitnesses[2].comparison.includes("लग्ने"));
 assert.ok(result.nirnayaSindhuVidyarambhaWitnesses[3].text.includes("स्वां विद्यां च"));
 const dateEvidence=result.anadhyayaDateEvidence;
 assert.equal(dateEvidence.find(x=>x.kind==="manvadi").events.length,14);
 assert.equal(dateEvidence.find(x=>x.kind==="yugadi").events.length,4);
 assert.equal(dateEvidence.find(x=>x.kind==="sopapada").events.length,4);
 assert.equal(dateEvidence.find(x=>x.kind==="chaturmasya-dvitiya").events.length,3);
 assert.deepEqual(dateEvidence.find(x=>x.kind==="ashtaka").tithiPhases,[7,8,9]);
 assert.equal(dateEvidence.find(x=>x.kind==="sankranti").definition,"सूर्यस्य निरयनसंक्रांतिदिनम्");
 assert.ok(dateEvidence.find(x=>x.kind==="chaturmasya-dvitiya").monthBasis.includes("कृष्णादि"));
 assert.deepEqual(dateEvidence.find(x=>x.kind==="chaturmasya-dvitiya").events.map(x=>x.month),["chaitra","shravana","margashirsha"]);
 assert.deepEqual(dateEvidence.find(x=>x.kind==="chaturmasya-dvitiya").events.map(x=>x.sourceMonth),["फाल्गुन","आषाढ","ऊर्ज"]);
 assert.equal(result.sourceScanProvenance.length,2);
 assert.ok(result.sourceScanProvenance[0].scanLeaves.includes("n198"));
 assert.ok(result.sourceScanProvenance[1].scanLeaves.includes("n390"));
 assert.deepEqual(result.anadhyayaRuleMatrix.map(x=>x.kind),["nitya","naimittika","sopapada","manvadi-yugadi","chaturmasya-dvitiya","ashtaka","nirayana-sankranti","hari-shayana-bodhana","pradosha-previous-day","nirnaya-sindhu-vasishtha-prev-next"]);
 assert.ok(result.anadhyayaRuleMatrix.find(x=>x.kind==="pradosha-previous-day").scope.includes("प्रदोष-सद्भाव"));
 assert.ok(result.anadhyayaRuleMatrix.find(x=>x.kind==="nirnaya-sindhu-vasishtha-prev-next").texts[0].includes("पूर्वेद्युस्तस्य चैवापरेहनि"));
 assert.equal(result.anadhyayaPolicyProfiles.defaultProfile,null);
 assert.deepEqual(result.anadhyayaPolicyProfiles.profiles.map(x=>x.id),["piyushadhara_pradosha_only","strict_vasishtha_prev_next_day"]);
 assert.ok(result.anadhyayaPolicyProfiles.profiles.every(x=>x.enabledByDefault===false));
 assert.equal(result.dhanurvidyaWitnesses.length,5);

 assert.ok(result.textualVariants.some(x=>x.edition.includes("1945")&&x.reading.includes("विशनिश")));
 assert.ok(result.textualVariants.some(x=>x.edition.includes("1913")&&x.reading.includes("शनिशशि")));
 assert.ok(result.textualVariants.some(x=>x.subject.includes("Shridhara")&&x.reading.includes("राशौ")));

 assert.ok(result.nakshatraWitnesses[1].text.includes("पूर्वांत्यभेष्व"));
 assert.ok(result.nakshatraWitnesses[3].text.includes("पूर्वात्रये"));
 assert.ok(result.nakshatraWitnesses[0].note.includes("वैकल्पिक"));

});

test("first stone source screens remain outside the generic ceremony engine",()=>{
 for(const id of shilanyasaScreenIds){
  assert.ok(!ceremonyScreenIds.includes(id));
  assert.throws(()=>ceremonyScreen(id,{}));
  const r=shilanyasaScreen(id,{});
  assert.equal(r.status,"incomplete");
  assert.ok(r.pending.length);
  assert.ok(r.missing.includes("nakshatra"));
 }
 for(const id of ["khata","bhumi-puja","stambha","grihapraveshaNew","unknown"])
  assert.throws(()=>shilanyasaScreen(id,{}));
});
test("Samarangana 35.1–4 checks nine stars, waxing paksha, four fixed signs exhaustively",()=>{
 const stars=[0,3,7,11,12,20,21,25,26],fixed=[2,5,8,11];
 let passes=0;
 for(let nakshatra=0;nakshatra<27;nakshatra++)for(let tithi=0;tithi<30;tithi++)for(let lagna=1;lagna<=12;lagna++){
  const r=shilanyasaScreen("samarangana",{nakshatra,tithi,lagna});
  assert.equal(r.failed.includes("nakshatra"),!stars.includes(nakshatra));
  assert.equal(r.failed.includes("paksha"),tithi>=15);
  assert.equal(r.failed.includes("lagna"),!fixed.includes(lagna));
  assert.deepEqual(r.missing,[]);
  assert.ok(r.pending.includes("sthira-graha-weekday"));
  assert.ok(r.pending.includes("benefic-friend-aspects"));
  assert.equal(r.status,r.failed.length?"base-conditions-not-met":"incomplete");
  if(!r.failed.length)passes++;
 }
 assert.equal(passes,9*15*4);
 assert.deepEqual(shilanyasaScreen("samarangana",{}).missing,["nakshatra","paksha","lagna"]);
});
test("Both Vyavaharasara common-text witnesses support Mrigashira without certifying a muhurta",()=>{
 const stars=[0,3,7,11,12,20,21,25,26];
 for(let nakshatra=0;nakshatra<27;nakshatra++)for(let tithi=0;tithi<30;tithi++)for(let lagna=1;lagna<=12;lagna++){
  const input={nakshatra,tithi,lagna};
  const ns=shilanyasaScreen("vyavaharasara-nirnayasindhu",input);
  const jn=shilanyasaScreen("vyavaharasara-jyotirnibandha",input);
  const supported=stars.includes(nakshatra)||nakshatra===4;
  assert.equal(ns.status,supported?"incomplete":"base-conditions-not-met");
  assert.equal(jn.status,supported?"incomplete":"base-conditions-not-met");
  assert.deepEqual(ns.missing,[]);
  assert.deepEqual(jn.missing,[]);
  assert.deepEqual(ns.failed,supported?[]:["nakshatra"]);
  assert.deepEqual(jn.failed,supported?[]:["nakshatra"]);
  assert.ok(ns.pending.length&&jn.pending.length);
  assert.ok(!ns.pending.includes("mrigashira-reading-variant"));
 }
});
test("first stone invalid numeric indices are rejected without silently normalizing",()=>{
 for(const id of shilanyasaScreenIds)for(const input of [{nakshatra:-1},{nakshatra:27},{nakshatra:4.5},{nakshatra:"4"},{tithi:30},{tithi:-1},{lagna:0},{lagna:13}])
  assert.throws(()=>shilanyasaScreen(id,input),RangeError);
});

test("Vidyarambha returned source evidence cannot mutate the canonical witnesses or anadhyaya defaults",()=>{
 const args={tithi:1,weekday:4,nakshatra:0,lagna:2,ayana:"U"};
 const before=structuredClone(ceremonyScreen("vidyarambha",args));
 const userCopy=ceremonyScreen("vidyarambha",args);
 userCopy.weekdayWitnesses[0].weekdays.splice(0,4,6);
 userCopy.tithiWitnesses[0].rootDerived.push(15);
 userCopy.sourceScanProvenance[0].scanLeaves[0]="wrong-leaf";
 userCopy.planetaryHouseWitnesses[2].houseRules[0].houses.push(10);
 userCopy.anadhyayaPolicyProfiles.defaultProfile="strict_vasishtha_prev_next_day";
 userCopy.anadhyayaPolicyProfiles.profiles[0].enabledByDefault=true;
 userCopy.anadhyayaRuleMatrix[0].texts.length=0;
 userCopy.nakshatraWitnesses.pop();
 userCopy.pending.push("forged-source");
 assert.deepEqual(ceremonyScreen("vidyarambha",args),before);
});

test("Mandavya scan-specific face indication: 27 nakshatras for each of three separate acts",()=>{
 const expected=["lateral","down","down","up","lateral","up","lateral","up","down","down","down","up","lateral","lateral","lateral","down","lateral","lateral","down","down","up","up","up","up","down","up","lateral"];
 assert.deepEqual(mandavyaNakshatraActivityIds,["khata","shilanyasa","patta"]);
 for(const activity of mandavyaNakshatraActivityIds){
  assert.ok(!ceremonyScreenIds.includes(activity));
  assert.throws(()=>ceremonyScreen(activity,{}));
  let matched=0;
  const requiredFace=activity==="khata"?"down":"up";
  for(let nakshatra=0;nakshatra<27;nakshatra++){
   const r=mandavyaNakshatraScreen(activity,{nakshatra});
   assert.equal(r.face,expected[nakshatra]);
   assert.equal(r.requiredFace,requiredFace);
   const matches=expected[nakshatra]===requiredFace;
   assert.equal(r.matches,matches);
   assert.equal(r.status,matches?"incomplete":"not-indicated-by-source");
   assert.equal(r.scope,"nakshatra-face-only");
   assert.equal(r.evidenceStatus,"verified-scan");
   assert.deepEqual(r.missing,[]);
   assert.ok(r.pending.length);
   if(matches)matched++;
  }
  assert.equal(matched,9);
  for(const input of [{},{nakshatra:null}]){
   const r=mandavyaNakshatraScreen(activity,input);
   assert.equal(r.matches,null);assert.equal(r.face,null);
   assert.equal(r.status,"incomplete");assert.deepEqual(r.missing,["nakshatra"]);
  }
  for(const nakshatra of [-1,27,NaN,Infinity,4.5,"4",false])
   assert.throws(()=>mandavyaNakshatraScreen(activity,{nakshatra}),RangeError);
 }
 for(const activity of ["bhumi-pujana","stambha","house","temple","toString",null])
  assert.throws(()=>mandavyaNakshatraScreen(activity,{}),RangeError);
});


test("Nrisimha Vidyarambha house clauses are exhaustive without inferring unlisted prohibitions",()=>{
 const expected={
  benefic:["auspicious","auspicious","auspicious","auspicious","auspicious","not-specified","auspicious","inauspicious","auspicious","auspicious","praised","not-specified"],
  malefic:["not-specified","not-specified","auspicious","not-specified","not-specified","auspicious","not-specified","inauspicious","not-specified","auspicious","praised","not-specified"]
 };
 for(let house=1;house<=12;house++)for(const nature of ["benefic","malefic",null]){
  const r=vidyarambhaNrisimhaHouseScreen({house,nature});
  const indication=nature==null?(house===8?"inauspicious":house===11?"praised":null):expected[nature][house-1];
  assert.equal(r.indication,indication,`house ${house}, nature ${nature}`);
  assert.deepEqual(r.missing,indication===null?["nature"]:[]);
  assert.equal(r.status,"incomplete");
  assert.equal(r.scope,"individual-graha-house-only");
  assert.ok(r.source.includes("Piyushadhara 1945 printed p.198"));
  assert.ok(r.pending.includes("natural-vs-functional-benefic-or-malefic"));
  assert.ok(r.pending.includes("priority-between-general-benefic-kendra-trikona-rule-and-Nrisimha-house-rule"));
  assert.equal(r.sourceTerm==null,indication==null||indication==="not-specified");
 }
 assert.equal(vidyarambhaNrisimhaHouseScreen({house:8}).sourceTerm,"रंध्रस्था");
 assert.equal(vidyarambhaNrisimhaHouseScreen({house:11}).sourceTerm,"सर्वे लाभे प्रशस्ताः");
 assert.deepEqual(vidyarambhaNrisimhaHouseScreen().missing,["house"]);
 assert.equal(vidyarambhaNrisimhaHouseScreen({nature:"benefic"}).indication,null);
});
test("Nrisimha partial screen rejects malformed inputs and cannot certify Vidyarambha",()=>{
 for(const house of [0,13,-1,1.5,"8",NaN,Infinity,[]]){
  assert.throws(()=>vidyarambhaNrisimhaHouseScreen({house}),RangeError);
 }
 for(const nature of ["","unknown","natural","toString","__proto__",1,[],{}]){
  assert.throws(()=>vidyarambhaNrisimhaHouseScreen({house:8,nature}),RangeError);
 }
 const r=vidyarambhaNrisimhaHouseScreen({house:11});
 r.pending.length=0;
 assert.ok(vidyarambhaNrisimhaHouseScreen({house:11}).pending.length);
 assert.ok(!ceremonyScreenIds.includes("vidyarambhaNrisimhaHouseScreen"));
 const ceremony=ceremonyScreen("vidyarambha",{tithi:1,weekday:4,nakshatra:0,lagna:2,ayana:"U"});
 assert.equal(ceremony.status,"incomplete");
 assert.ok(ceremony.missing.includes("planetary-house-computation-and-priority"));
});

test("Vidyarambha: all 135 witness/27-nakshatra combinations preserve independent source lists",()=>{
 const expected={
  shripati_shravana_traya:[1,5,6,7,8,9,11,13,14,15,19,20,22,23,24,25],
  shripati_shravana_only:[1,5,6,7,8,9,11,13,14,15,19,20,22,25],
  maheshvara:[1,5,6,7,8,9,11,13,14,15,17,19,20,22,23,24,25,27],
  vishvaprakasha:[1,5,6,7,8,9,11,13,14,15,17,19,20,22,23,24,25,27],
  vasishtha:[1,5,6,7,8,9,11,13,14,15,19,20,22,25]
 };
 assert.deepEqual(vidyarambhaNakshatraSourceIds,Object.keys(expected));
 for(const [id,numbers] of Object.entries(expected)){
  for(let n=0;n<27;n++){
   const result=vidyarambhaNakshatraWitnessScreen(id,{nakshatra:n});
   assert.equal(result.matches,numbers.includes(n+1),id+" "+(n+1));
   assert.equal(result.nakshatraNumber,n+1);
   assert.equal(result.sourceProfile,id);
   assert.equal(result.status,"incomplete");
   assert.equal(result.scope,"nakshatra-witness-only");
   assert.ok(result.pending.includes("nakshatra-selection-policy"));
  }
 }
 assert.notEqual(vidyarambhaNakshatraWitnessScreen("maheshvara",{nakshatra:26}).authority,
                 vidyarambhaNakshatraWitnessScreen("vishvaprakasha",{nakshatra:26}).authority);
 assert.equal(vidyarambhaNakshatraWitnessScreen("vasishtha",{nakshatra:21}).evidenceStatus,"corroborated-commentarial-reading");
});
test("Vidyarambha witness diagnostics require explicit profile and valid zero-based nakshatra",()=>{
 for(const id of [undefined,null,"","toString","__proto__","all",0,["maheshvara"]])
  assert.throws(()=>vidyarambhaNakshatraWitnessScreen(id,{nakshatra:0}),RangeError);
 for(const id of vidyarambhaNakshatraSourceIds){
  for(const n of [-1,27,1.5,"22",NaN,Infinity])assert.throws(()=>vidyarambhaNakshatraWitnessScreen(id,{nakshatra:n}),RangeError);
  const missing=vidyarambhaNakshatraWitnessScreen(id);
  assert.equal(missing.matches,null);
  assert.deepEqual(missing.missing,["nakshatra"]);
  missing.pending.length=0;
  assert.ok(vidyarambhaNakshatraWitnessScreen(id).pending.length>0);
 }
 const generic=ceremonyScreen("vidyarambha",{nakshatra:22,tithi:1,weekday:4});
 assert.equal(generic.status,"incomplete");
 assert.ok(generic.missing.includes("nakshatra-selection-policy"));
 assert.deepEqual(PUBLIC_MUHURTA_ACTIVITIES.map(a=>a.id),["homa","buy"]);
});

test("Vidyarambha Gautama nitya witness: 1, 8, 14 and 15 in each paksha",()=>{
 assert.deepEqual(vidyarambhaAnadhyayaTithiSourceIds,["gautama-nitya","garga-chaturmasya-dvitiya","mc-manvadi","mc-yugadi","mc554-listed-tithis","piyushadhara-smriti-sopapada","nirnaya-sindhu-smrityarthasara-sopapada"]);
 const phases=[1,8,14,15];
 for(let tithi=0;tithi<30;tithi++){
  const r=vidyarambhaAnadhyayaTithiWitnessScreen("gautama-nitya",{tithi});
  assert.equal(r.matches,phases.includes(tithi%15+1));
  assert.equal(r.status,"incomplete");assert.equal(r.scope,"tithi-witness-only");
 }
 assert.equal(vidyarambhaAnadhyayaTithiWitnessScreen("gautama-nitya").matches,null);
 assert.throws(()=>vidyarambhaAnadhyayaTithiWitnessScreen("gautama-nitya",{tithi:30}),RangeError);
});
test("Vidyarambha Garga ordinary month pairs preserve the same physical Krishna Dvitiya",()=>{
 const months=["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"];
 const expected={amanta:["ashadha","phalguna","kartika"],purnimanta:["shravana","chaitra","margashirsha"]};
 const fn=(x)=>vidyarambhaAnadhyayaTithiWitnessScreen("garga-chaturmasya-dvitiya",x);
 for(const [monthConvention,allowed] of Object.entries(expected))for(const month of months)for(let tithi=0;tithi<30;tithi++){
  const r=fn({monthConvention,month,tithi,monthKind:"ordinary"});
  assert.equal(r.matches,tithi===16&&allowed.includes(month));
  assert.equal(r.status,"incomplete");
 }
 for(let i=0;i<3;i++){
  const a=fn({monthConvention:"amanta",month:expected.amanta[i],tithi:16,monthKind:"ordinary"});
  const p=fn({monthConvention:"purnimanta",month:expected.purnimanta[i],tithi:16,monthKind:"ordinary"});
  assert.equal(a.amantaEventMonth,expected.amanta[i]);assert.equal(p.amantaEventMonth,a.amantaEventMonth);
 }
 const full={monthConvention:"amanta",month:"ashadha",tithi:16,monthKind:"ordinary"};
 for(const key of Object.keys(full)){
  const input={...full};delete input[key];const r=fn(input);
  assert.equal(r.matches,null);assert.ok(r.missing.includes(key));
 }
 for(const monthKind of ["adhika","kshaya"]) {
  const r=fn({...full,monthKind});assert.equal(r.matches,null);assert.ok(r.pending.includes("exceptional-lunar-month-policy"));
 }
 for(const change of [{month:"unknown"},{monthConvention:"auto"},{monthKind:"unknown"},{tithi:"16"}])assert.throws(()=>fn({...full,...change}),RangeError);
 assert.throws(()=>vidyarambhaAnadhyayaTithiWitnessScreen("default",full),RangeError);
 assert.deepEqual(PUBLIC_MUHURTA_ACTIVITIES.map(x=>x.id),["homa","buy"]);
});

test("MC 1.57 Manvadi/Yugadi tithi witnesses preserve the same event across month conventions",()=>{
 const months=["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"];
 const expected={
  "mc-manvadi":["chaitra:2","chaitra:14","kartika:14","kartika:11","ashadha:9","ashadha:14","jyeshtha:14","phalguna:14","ashvina:8","magha:6","pausha:10","bhadrapada:2","shravana:22","shravana:29"],
  "mc-yugadi":["kartika:8","vaishakha:2","bhadrapada:27","magha:29"]
 };
 for(const [id,events] of Object.entries(expected)){
  let matches=0;
  for(const [i,month] of months.entries())for(let tithi=0;tithi<30;tithi++){
   const expectedMatch=events.includes(month+":"+tithi);
   const amanta=vidyarambhaAnadhyayaTithiWitnessScreen(id,{month,tithi,monthConvention:"amanta",monthKind:"ordinary"});
   const purnimanta=vidyarambhaAnadhyayaTithiWitnessScreen(id,{month:months[(i+(tithi>=15?1:0))%12],tithi,monthConvention:"purnimanta",monthKind:"ordinary"});
   assert.equal(amanta.matches,expectedMatch);assert.equal(purnimanta.matches,expectedMatch);
   assert.equal(amanta.status,"incomplete");
   if(amanta.matches)matches++;
  }
  assert.equal(matches,events.length);
  for(const monthKind of ["adhika","kshaya"])assert.equal(vidyarambhaAnadhyayaTithiWitnessScreen(id,{month:"chaitra",tithi:2,monthConvention:"amanta",monthKind}).matches,null);
  assert.equal(vidyarambhaAnadhyayaTithiWitnessScreen(id,{month:"chaitra",tithi:2,monthKind:"ordinary"}).matches,null);
 }
});
test("MC 5.55 pradosha witnesses use night-relative prahara boundaries, not fixed civil hours",()=>{
 const sunsetMs=Date.UTC(2027,0,1,12),nextSunriseMs=sunsetMs+12*3600000;
 const base={sunsetMs,nextSunriseMs};
 for(const offset of [0,15])for(const [phase,hours] of [[3,3],[6,4.5]]){
  const threshold=sunsetMs+hours*3600000;
  const f=transitionMs=>vidyarambhaPradoshaWitnessScreen({...base,fromTithi:offset+phase-1,toTithi:offset+phase,transitionMs});
  assert.equal(f(threshold-1).matches,true);assert.equal(f(threshold+1).matches,false);
  assert.equal(f(threshold).matches,null);assert.equal(f(threshold).thresholdMs,threshold);
  assert.equal(f(sunsetMs-1).matches,null);
 }
 const midpoint=sunsetMs+6*3600000,edges={nishithaStartMs:midpoint-24*60000,nishithaEndMs:midpoint+24*60000};
 for(const offset of [0,15]){
  const f=(transitionMs,extra={})=>vidyarambhaPradoshaWitnessScreen({...base,fromTithi:11+offset,toTithi:12+offset,transitionMs,...extra});
  assert.equal(f(midpoint-1).matches,null);
  assert.equal(f(edges.nishithaStartMs-1,edges).matches,true);
  assert.equal(f(midpoint,edges).matches,null);
  assert.equal(f(edges.nishithaEndMs+1,edges).matches,false);
 }
 assert.equal(vidyarambhaPradoshaWitnessScreen({...base,fromTithi:0,toTithi:1,transitionMs:sunsetMs+1000}).matches,false);
 assert.throws(()=>vidyarambhaPradoshaWitnessScreen({...base,fromTithi:2,toTithi:5,transitionMs:sunsetMs+1000}),RangeError);
 assert.deepEqual(PUBLIC_MUHURTA_ACTIVITIES.map(x=>x.id),["homa","buy"]);
});

test("Ashtaka literal month-label witness preserves four Krishna three-day groups",()=>{
 const months=["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"];
 let matches=0;
 for(const sourceMonth of months)for(let tithi=0;tithi<30;tithi++){
  const r=vidyarambhaAshtakaWitnessScreen({sourceMonth,tithi,monthKind:"ordinary"});
  assert.equal(r.matches,["ashvina","pausha","magha","phalguna"].includes(sourceMonth)&&[21,22,23].includes(tithi));
  assert.equal(r.status,"incomplete");if(r.matches)matches++;
 }
 assert.equal(matches,12);
 assert.equal(vidyarambhaAshtakaWitnessScreen({sourceMonth:"pausha",tithi:22,monthKind:"adhika"}).matches,null);
 assert.equal(vidyarambhaAshtakaWitnessScreen({month:"pausha",tithi:22,monthKind:"ordinary"}).matches,null);
});


test("Dharmasindhu paksini selects actual three consecutive day/night intervals only",()=>{
 const h=3600000;
 const edges={previousSunsetMs:-12*h,sunriseMs:0,sunsetMs:11*h,nextSunriseMs:24*h,nextSunsetMs:36*h};
 for(let sign=0;sign<12;sign++){
  const day=vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sign,ingressMs:5*h});
  const night=vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sign,ingressMs:20*h});
  if([0,3,6,9].includes(sign)){
   assert.deepEqual(day.interval,{startMs:-12*h,endMs:24*h,segments:["previous-night","day","following-night"]});
   assert.deepEqual(night.interval,{startMs:0,endMs:36*h,segments:["day","night","following-day"]});
   assert.equal(day.matches,true);assert.equal(night.matches,true);
  }else{
   assert.equal(day.matches,null);assert.equal(night.interval,null);
  }
  assert.equal(day.status,"incomplete");
 }
 for(const ingressMs of [0,11*h,24*h])assert.equal(vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sign:0,ingressMs}).matches,null);
 assert.equal(vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sign:0}).matches,null);
 assert.throws(()=>vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sign:0,ingressMs:25*h}),RangeError);
 assert.throws(()=>vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sunsetMs:-h,sign:0,ingressMs:h}),RangeError);
 assert.throws(()=>vidyarambhaPaksiniSankrantiWitnessScreen({...edges,sign:12,ingressMs:h}),RangeError);
});

test("Dharmasindhu trimuhurta only evaluates both caller-supplied threshold windows",()=>{
 const h=3600000;
 const input={tithiStartMs:0,tithiEndMs:22*h,firstTrimuhurtaStartMs:2*h,firstSunsetMs:4*h,secondSunriseMs:17*h,secondTrimuhurtaEndMs:20*h};
 const check=x=>vidyarambhaTrimuhurtaWitnessScreen({...input,...x});
 assert.equal(check({}).matches,true);
 assert.equal(check({tithiStartMs:2*h,tithiEndMs:20*h}).matches,true);
 assert.equal(check({tithiStartMs:2*h+1}).matches,false);
 assert.equal(check({tithiEndMs:20*h-1}).matches,false);
 assert.equal(check({firstTrimuhurtaStartMs:null}).matches,null);
 assert.equal(check({}).status,"incomplete");
 assert.throws(()=>check({tithiEndMs:-1}),RangeError);
 assert.throws(()=>check({secondSunriseMs:3*h}),RangeError);
 assert.throws(()=>check({firstTrimuhurtaStartMs:2.5}),RangeError);
});


test("Ordinary night ingress punya day uses local night midpoint and excludes four paksini signs",()=>{
 const h=3600000;
 const input={sunsetMs:18*h,nextSunriseMs:32*h};
 for(let sign=0;sign<12;sign++){
  const check=ingressMs=>vidyarambhaOrdinaryNightSankrantiWitnessScreen({...input,sign,ingressMs});
  const special=[0,3,6,9].includes(sign);
  assert.deepEqual(check(25*h-1).days,special?null:["previous-day"]);
  assert.deepEqual(check(25*h).days,special?null:["previous-day","following-day"]);
  assert.deepEqual(check(25*h+1).days,special?null:["following-day"]);
  assert.equal(check(18*h).days,null);assert.equal(check(32*h).days,null);
  assert.equal(check(25*h).status,"incomplete");
 }
 assert.equal(vidyarambhaOrdinaryNightSankrantiWitnessScreen({...input,sign:1}).days,null);
 assert.throws(()=>vidyarambhaOrdinaryNightSankrantiWitnessScreen({...input,sign:1,ingressMs:25*h,nextSunriseMs:17*h}),RangeError);
});

test("Annaprashana commentary distinguishes purna and kshina Moon specifically in lagna",()=>{
 for(let moonHouse=1;moonHouse<=12;moonHouse++)for(const moonCondition of ["purna","kshina"]){
  const r=annaprashanaMoonLagnaWitnessScreen({moonHouse,moonCondition});
  assert.equal(r.status,"incomplete");
  assert.equal(r.finding,moonHouse===1?(moonCondition==="purna"?"praised":"prohibited"):null);
 }
 assert.deepEqual(annaprashanaMoonLagnaWitnessScreen({moonHouse:1}).missing,["source-defined-moon-condition"]);
 assert.equal(annaprashanaMoonLagnaWitnessScreen({}).finding,null);
 assert.throws(()=>annaprashanaMoonLagnaWitnessScreen({moonHouse:0}),RangeError);
 assert.throws(()=>annaprashanaMoonLagnaWitnessScreen({moonHouse:1,moonCondition:"waxing"}),RangeError);
});
test("Narada Annaprashana time witness is separate and requires supplied forenoon boundaries",()=>{
 const input={sunriseMs:100,forenoonEndMs:200};
 for(let tithi=0;tithi<30;tithi++)for(const instantMs of [99,100,199,200]){
  const r=annaprashanaNaradaTimeWitnessScreen({...input,tithi,instantMs});
  assert.equal(r.matches,tithi<15&&instantMs>=100&&instantMs<200);
  assert.equal(r.status,"incomplete");
 }
 assert.equal(annaprashanaNaradaTimeWitnessScreen({tithi:2}).matches,null);
 assert.equal(annaprashanaNaradaTimeWitnessScreen({...input,instantMs:150}).matches,null);
 assert.throws(()=>annaprashanaNaradaTimeWitnessScreen({tithi:30}),RangeError);
 assert.throws(()=>annaprashanaNaradaTimeWitnessScreen({sunriseMs:200,forenoonEndMs:100}),RangeError);
 assert.throws(()=>annaprashanaNaradaTimeWitnessScreen({instantMs:NaN}),RangeError);
 assert.ok(!PUBLIC_MUHURTA_ACTIVITIES.includes("annaprashana"));
});

test("Nishitha comparison requires an explicit convention and never promotes a default",()=>{
 const sunsetMs=Date.UTC(2027,0,1,12);
 const minute=60000;
 for(const hour of [8,10,12,14,16]){
  const nextSunriseMs=sunsetMs+hour*60*minute;
  const input={sunsetMs,nextSunriseMs};
  const mid=sunsetMs+hour*30*minute;
  const fixed=vidyarambhaNishithaWindow({...input,mode:"fixed_2_ghati"});
  const relative=vidyarambhaNishithaWindow({...input,mode:"ratrimana_15th"});
  assert.equal(fixed.nishithaStartMs,mid-24*minute);
  assert.equal(fixed.nishithaEndMs,mid+24*minute);
  assert.equal(relative.nishithaStartMs,mid-hour*2*minute);
  assert.equal(relative.nishithaEndMs,mid+hour*2*minute);
  for(const window of [fixed,relative]){
   assert.equal(window.status,"incomplete");
   const f=transitionMs=>vidyarambhaPradoshaWitnessScreen({...input,fromTithi:11,toTithi:12,transitionMs,nishithaStartMs:window.nishithaStartMs,nishithaEndMs:window.nishithaEndMs});
   assert.equal(f(window.nishithaStartMs-1).matches,true);
   assert.equal(f(window.nishithaStartMs).matches,null);
   assert.equal(f(window.nishithaEndMs).matches,null);
   assert.equal(f(window.nishithaEndMs+1).matches,false);
  }
  const noMode=vidyarambhaNishithaWindow(input);
  assert.deepEqual(noMode.missing,["mode"]);
  assert.equal(noMode.nishithaStartMs,null);
 }
 const odd=vidyarambhaNishithaWindow({sunsetMs,nextSunriseMs:sunsetMs+12*60*minute+1,mode:"ratrimana_15th"});
 assert.equal(odd.nishithaStartMs,sunsetMs+336*minute);
 assert.equal(odd.nishithaEndMs,sunsetMs+384*minute+1);
 assert.throws(()=>vidyarambhaNishithaWindow({mode:"auto"}),RangeError);
 assert.throws(()=>vidyarambhaNishithaWindow({sunsetMs,nextSunriseMs:sunsetMs,mode:"ratrimana_15th"}),RangeError);
 assert.throws(()=>vidyarambhaNishithaWindow({sunsetMs,nextSunriseMs:sunsetMs+48*minute,mode:"fixed_2_ghati"}),RangeError);
});


test("Three independently scanned Sopapada readings remain separate across all ordinary lunar dates",()=>{
 const months=["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"];
 const expected={
  "mc554-listed-tithis":["jyeshtha:1","ashadha:9","pausha:10","magha:11"],
  "piyushadhara-smriti-sopapada":["jyeshtha:1","ashadha:9","magha:3","magha:11"],
  "nirnaya-sindhu-smrityarthasara-sopapada":["jyeshtha:1","ashvina:9","magha:3","magha:11"]
 };
 for(const [id,events] of Object.entries(expected)){
  for(const monthConvention of ["amanta","purnimanta"]){
   let count=0;
   for(const month of months)for(let tithi=0;tithi<30;tithi++){
    const r=vidyarambhaAnadhyayaTithiWitnessScreen(id,{month,monthConvention,monthKind:"ordinary",tithi});
    const match=events.includes(month+":"+tithi);
    assert.equal(r.matches,match,id+" "+month+" "+tithi);
    assert.equal(r.amantaEventMonth,match?month:null);
    assert.equal(r.status,"incomplete");
    assert.ok(r.scopeNote);
    assert.ok(r.pending.includes("sopapada-source-selection-and-ritual-scope"));
    if(match)count++;
   }
   assert.equal(count,4);
  }
  const input={month:"jyeshtha",tithi:1,monthConvention:"amanta",monthKind:"ordinary"};
  for(const key of Object.keys(input)){
   const r=vidyarambhaAnadhyayaTithiWitnessScreen(id,{...input,[key]:null});
   assert.equal(r.matches,null);assert.ok(r.missing.includes(key));
  }
  for(const monthKind of ["adhika","kshaya"]){
   const r=vidyarambhaAnadhyayaTithiWitnessScreen(id,{...input,monthKind});
   assert.equal(r.matches,null);assert.ok(r.pending.includes("exceptional-lunar-month-policy"));
  }
 }
 assert.deepEqual(PUBLIC_MUHURTA_ACTIVITIES.map(x=>x.id),["homa","buy"]);
});


test("Vasishtha adjacent days: complete three-state truth table, no recursive or same-day rule",()=>{
 const candidateDate="2027-01-02",f=vidyarambhaVasishthaAdjacentDayWitnessScreen;
 for(const previous of [true,false,null])for(const next of [true,false,null]){
  const r=f({candidateDate,days:[{date:"2027-01-01",anadhyaya:previous},{date:"2027-01-03",anadhyaya:next},{date:candidateDate,anadhyaya:true}]});
  assert.equal(r.prohibited,previous===true||next===true?true:previous===false&&next===false?false:null);
  assert.deepEqual(r.matchedDates,[...(previous===true?["2027-01-01"]:[]),...(next===true?["2027-01-03"]:[])]);
  assert.equal(r.status,"incomplete");
  assert.equal(r.sourceProfile,"strict_vasishtha_prev_next_day");
 }
 assert.equal(f({candidateDate,days:[{date:candidateDate,anadhyaya:true}]}).prohibited,null);
 assert.equal(f({candidateDate,days:[{date:"2027-01-04",anadhyaya:true}]}).prohibited,null);
 assert.equal(f({candidateDate,days:[{date:"2027-01-01",anadhyaya:true}]}).prohibited,true);
 assert.equal(f({candidateDate,days:[{date:"2027-01-01",anadhyaya:false}]}).prohibited,null);
 assert.equal(f().prohibited,null);
});
test("Vasishtha adjacent days: month, year, leap day and invalid calendar evidence",()=>{
 const f=vidyarambhaVasishthaAdjacentDayWitnessScreen;
 for(const [candidateDate,before,after] of [
  ["2027-01-01","2026-12-31","2027-01-02"],
  ["2028-03-01","2028-02-29","2028-03-02"],
  ["2027-03-01","2027-02-28","2027-03-02"],
  ["2028-02-29","2028-02-28","2028-03-01"]
 ]){
  assert.deepEqual(f({candidateDate,days:[]}).missing,[before,after]);
  assert.equal(f({candidateDate,days:[{date:before,anadhyaya:false},{date:after,anadhyaya:false}]}).prohibited,false);
 }
 for(const candidateDate of ["2027-02-29","2027-04-31","2027-1-01","2027-01-00","0000-01-01","0001-01-01","9999-12-31",123]){
  assert.throws(()=>f({candidateDate}),RangeError);
 }
 for(const days of [{},[null],[{date:"2027-02-29",anadhyaya:true}],[{date:"2027-01-01",anadhyaya:"false"}],[{date:"2027-01-01"}],[{date:"2027-01-01",anadhyaya:true},{date:"2027-01-01",anadhyaya:false}]]){
  assert.throws(()=>f({candidateDate:"2027-01-02",days}),RangeError);
 }
});
