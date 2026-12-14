import test from "node:test";
import assert from "node:assert/strict";
import {getShastriyaDetails,getShastriyaSourceGroups} from "../panchang-shastriya-details.mjs";
const groups=[
 ["रविवार",["रोहिणी","उत्तराफाल्गुनी","उत्तराषाढ़ा","उत्तराभाद्रपद"],/हवन/],
 ["सोमवार",["स्वाती","पुनर्वसु","श्रवण","धनिष्ठा","शतभिषा"],/बीजवपन/],
 ["मंगलवार",["भरणी","मघा","पूर्वाफाल्गुनी","पूर्वाषाढ़ा","पूर्वाभाद्रपद"],/ऋण लेना/],
 ["बुधवार",["विशाखा","कृत्तिका"],/विद्यारम्भ/],
 ["गुरुवार",["हस्त","अश्विनी","पुष्य"],/ग्रहशान्ति/],
 ["शुक्रवार",["मृगशीर्ष","रेवती","चित्रा","अनुराधा"],/धान्यरोपण/],
 ["शनिवार",["मूल","ज्येष्ठा","आर्द्रा","आश्लेषा"],/कृषि कार्य प्रशस्त नहीं/]
];
test("all weekdays receive source-specific work guidance without losing existing citations",()=>{
 for(const [day,,keyword] of groups){
  const g=getShastriyaDetails("vara",day);
  assert.match(g.rows.find(r=>r[0]==="परंपरागत कार्य-विधान")[1],keyword);
  assert.ok(g.rows.some(r=>r[0]==="वाराधिपति"));
  const refs=getShastriyaSourceGroups(g);
  assert.ok(refs.some(r=>r.id==="narada-purana"));
  const printed=refs.filter(r=>r.id==="ganesh-martand-panchang");
  assert.equal(printed.length,1);assert.equal(printed[0].url,null);
 }
});
test("all 27 nakshatras map to the matching weekday category; no new Abhijit daily sector",()=>{
 const seen=new Set();
 for(const [day,stars] of groups)for(const star of stars){
  seen.add(star);
  const g=getShastriyaDetails("nakshatra",star);
  assert.ok(g.rows.find(r=>r[0]==="समान संज्ञा वाला वार")[1].startsWith(day));
  assert.ok(getShastriyaSourceGroups(g).some(r=>r.id==="ganesh-martand-panchang"));
  assert.ok(g.rows.some(r=>r[0]==="देवता"));
 }
 assert.equal(seen.size,27);
 assert.equal(getShastriyaDetails("nakshatra","अभिजित्"),null);
});
