import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const data=JSON.parse(await readFile(new URL("../data/janma-nakshatra-knowledge.json",import.meta.url),"utf8"));
test("27 indexed profiles and 108 consecutive pada intervals",()=>{assert.equal(data.records.length,27);for(const [i,r] of data.records.entries()){assert.equal(r.index,i);assert.equal(r.startArcmin,i*800);assert.equal(r.endArcmin,(i+1)*800);assert.equal(r.padas.length,4);for(const [j,p] of r.padas.entries()){assert.equal(p.pada,j+1);assert.equal(p.startArcmin,i*800+j*200);assert.equal(p.endArcmin,p.startArcmin+200);assert.ok(p.letter&&p.rashi&&p.navamsha);}assert.ok(r.birth.sanskrit&&r.birth.meaning&&data.sources[r.birth.source]);}});
test("traditional matching classifications retain nine members per gana and nadi",()=>{for(const key of ["gana","nadi"]){const groups={};for(const r of data.records)(groups[r.traditional[key]]??=[]).push(r);assert.equal(Object.keys(groups).length,3);for(const v of Object.values(groups))assert.equal(v.length,9);}assert.equal(data.records[0].traditional.yoni,"अश्व");assert.equal(data.records[20].traditional.yoni,"नकुल");});

const namingTable=[["अश्विनी","चु","चे","चो","ला"],["भरणी","ली","लू","ले","लो"],["कृत्तिका","अ","ई","उ","ए"],["रोहिणी","ओ","वा","वी","वु"],["मृगशीर्ष","वे","वो","का","की"],["आर्द्रा","कु","घ","ङ","छ"],["पुनर्वसु","के","को","हा","ही"],["पुष्य","हु","हे","हो","डा"],["आश्लेषा","डी","डू","डे","डो"],["मघा","मा","मी","मू","मे"],["पूर्वाफाल्गुनी","मो","टा","टी","टू"],["उत्तराफाल्गुनी","टो","पा","पी","पू"],["हस्त","पू","ष","ण","ठ"],["चित्रा","पे","पो","रा","री"],["स्वाती","रू","रे","रो","ता"],["विशाखा","ती","तू","ते","तो"],["अनुराधा","ना","नी","नू","ने"],["ज्येष्ठा","नो","या","यी","यू"],["मूल","ये","यो","भा","भी"],["पूर्वाषाढ़ा","भू","धा","फा","ढा"],["उत्तराषाढ़ा","भे","भो","जा","जी"],["श्रवण","खी","खू","खे","खो"],["धनिष्ठा","गा","गी","गु","गे"],["शतभिषा","गो","सा","सी","सू"],["पूर्वाभाद्रपद","से","सो","दा","दी"],["उत्तराभाद्रपद","दू","थ","झ","ञ"],["रेवती","दे","दो","च","ची"]];

test("source-reviewed initial catalogue and future approved sections",()=>{
 assert.equal(data.status,"approved");
 const expectedGana=["देव","मनुष्य","राक्षस","मनुष्य","देव","मनुष्य","देव","देव","राक्षस","राक्षस","मनुष्य","मनुष्य","देव","राक्षस","देव","राक्षस","देव","राक्षस","राक्षस","मनुष्य","मनुष्य","देव","राक्षस","राक्षस","मनुष्य","मनुष्य","देव"];
 const expectedYoni=["अश्व","गज","मेष","सर्प","सर्प","श्वान","मार्जार","मेष","मार्जार","मूषक","मूषक","गौ","महिष","व्याघ्र","महिष","व्याघ्र","मृग","मृग","श्वान","वानर","नकुल","वानर","सिंह","अश्व","सिंह","गौ","गज"];
 const nadi=["आदि","मध्य","अन्त्य","अन्त्य","मध्य","आदि"];
 const rashis=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
 const periods=[7,20,6,10,7,18,16,19,17];
 const lords=["केतु","शुक्र","सूर्य","चन्द्रमा","मंगल","राहु","बृहस्पति","शनि","बुध"];
 const html=namingTable;
 for(const [i,r] of data.records.entries()){
  assert.equal(r.traditional.gana,expectedGana[i]);
  assert.equal(r.traditional.yoni,expectedYoni[i]);
  assert.equal(r.traditional.nadi,nadi[i%6]);
  assert.equal(r.dashaYears,periods[i%9]);
  assert.equal(r.dashaLord,lords[i%9]);
  assert.equal(r.name,html[i][0]);
  for(const [j,p] of r.padas.entries()){assert.equal(p.letter,html[i][j+1]);assert.equal(p.rashi,rashis[Math.floor((i*4+j)/9)]);assert.equal(p.navamsha,rashis[(i*4+j)%12]);}
 }
 for(const section of [...data.commonSections,...data.records.flatMap(r=>r.sections||[])])if(section.status==="approved"){
  assert.ok(section.title&&section.sourceKeys.length);
  for(const key of section.sourceKeys){assert.ok(data.sources[key]?.title);assert.equal(new URL(data.sources[key].url).protocol,"https:");}
 }
});

test("Vedic mantra excerpts cover all 27 profiles without conflating deity traditions",()=>{
 const refs=["3.1.2.10–11","3.1.2.11","3.1.1.1","3.1.1.1–2","3.1.1.2–3","3.1.1.3–4","3.1.1.4","3.1.1.5","3.1.1.5–6","3.1.1.6–7","3.1.1.7–8","3.1.1.8","3.1.1.9","3.1.1.9–10","3.1.1.10–11","3.1.1.11–12","3.1.2.1","3.1.2.1–2","3.1.2.2–3","3.1.2.3–4","3.1.2.4","3.1.2.5–6","3.1.2.6–7","3.1.2.7–8","3.1.2.8","3.1.2.9","3.1.2.9–10"];
 for(const [i,r] of data.records.entries()){
  const section=r.sections.filter(s=>s.title==="वैदिक नक्षत्रसूक्त — मंत्रांश एवं भावार्थ");
  assert.equal(section.length,1);const s=section[0];assert.equal(s.status,"approved");assert.ok(s.sourceKeys.includes("vedicNakshatra"));assert.equal(s.verses.length,1);assert.ok(s.verses[0].reference.includes(refs[i]));assert.ok(s.verses[0].sanskrit&&s.verses[0].meaning);assert.ok(s.paragraphs[0].includes("विस्वर"));
 }
 const section=i=>data.records[i].sections.find(s=>s.title==="वैदिक नक्षत्रसूक्त — मंत्रांश एवं भावार्थ");
 assert.equal(data.records[10].deity,"भग");assert.equal(section(10).rows[1][1],"अर्यमा");assert.equal(data.records[11].deity,"अर्यमा");assert.equal(section(11).rows[1][1],"भग");assert.ok(data.commonSections.some(s=>s.title==="अभिजित — वैदिक मंत्रांश"&&s.verses[0].reference.includes("3.1.2.5")));
});

test("institutional Nakshatra Vatika mapping covers all 27 without medical claims",()=>{
 const names=["कुचिला (कुचला)","आँवला","गूलर","जामुन","खैर","शीशम","बाँस","पीपल","नागकेसर","बरगद","ढाक","पाकड़","रीठा","बेल","अर्जुन","कटाई","मौलश्री","चीड़","साल","जलवेतस","कटहल","मदार","छ्योंकर","कदम्ब","आम","नीम","महुआ"];
 for(const [i,r] of data.records.entries()){
 const sections=r.sections.filter(s=>s.title==="नक्षत्र वृक्ष — वाटिका परम्परा");assert.equal(sections.length,1);const s=sections[0];assert.equal(s.status,"approved");assert.ok(s.sourceKeys.includes("vatikaBoard"));assert.equal(s.rows[1][1],names[i]);assert.ok(s.rows[0][1]&&s.rows[2][1]);assert.ok(s.paragraphs[0].includes("क्षेत्रीय"));
 }
 assert.ok(data.records[0].sections.find(s=>s.title==="नक्षत्र वृक्ष — वाटिका परम्परा").paragraphs.some(p=>p.includes("विषैला")));
 assert.ok(data.records[21].sections.find(s=>s.title==="नक्षत्र वृक्ष — वाटिका परम्परा").paragraphs.some(p=>p.includes("आँखों")));
});

test("botanical nomenclature corrections retain institutional provenance",()=>{const tree=i=>data.records[i].sections.find(s=>s.title==="नक्षत्र वृक्ष — वाटिका परम्परा");assert.equal(tree(19).rows[2][1],"Salix tetrasperma");assert.ok(tree(19).sourceKeys.includes("kewWillow"));assert.equal(tree(8).rows[3][1],"Mesua ferrea var. ferrea");assert.ok(tree(8).sourceKeys.includes("kewMesua"));});

test("all 27 profiles have correct source-specific Vishaghati offsets and rotating nine Tara groups",()=>{
 const offsets=[50,24,30,40,14,21,30,20,32,30,20,18,21,20,14,14,10,14,56,24,20,10,10,18,16,24,30];
 for(const [i,r] of data.records.entries()){
  const v=r.sections.find(s=>s.title==="नक्षत्र विषघटी (वर्ज्य काल)");assert.equal(v.rows[0][1],offsets[i]+" घटी");assert.equal(v.rows[1][1],offsets[i]+" से "+(offsets[i]+4)+" घटी");
  const tara=r.sections.find(s=>s.title==="जन्म नक्षत्र से नवतारा चक्र");assert.equal(tara.rows.length,9);
  for(const [k,row] of tara.rows.entries())assert.deepEqual(row[1].split(" · "),[0,9,18].map(n=>data.records[(i+k+n)%27].name));
  assert.equal(new Set(tara.rows.flatMap(row=>row[1].split(" · "))).size,27);
  const g=r.sections.find(s=>s.title==="नक्षत्र गण्डान्त");assert.equal(Boolean(g),[0,8,9,17,18,26].includes(i));if(g)assert.equal(g.rows[1][1],[0,9,18].includes(i)?"0 से 2":"58 से 60");
 }
});

test("birth-shanti and Abhukta Mula remain distinct from ordinary nakshatra profiles",()=>{
 for(const [i,r] of data.records.entries()){
 const sh=r.sections.filter(s=>s.title==="जन्म गण्डान्त — पारम्परिक शान्ति परिचय");
 const ab=r.sections.filter(s=>s.title==="अभुक्तमूल — आचार्यों के भिन्न मत");
 assert.equal(sh.length,[0,8,9,17,18,26].includes(i)?1:0);
 assert.equal(ab.length,[17,18].includes(i)?1:0);
 if(ab.length){assert.equal(ab[0].rows.length,5);assert.ok(ab[0].sourceKeys.includes("abhuktaMuhurta"));}
 }
 const common=data.commonSections.find(s=>s.title==="जन्म नक्षत्र शान्ति — समय के शास्त्रीय विकल्प");assert.ok(common.verses[0].reference.includes("93.4"));assert.ok(common.paragraphs[0].includes("27वें दिन"));
});
