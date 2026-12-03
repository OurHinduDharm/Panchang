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
