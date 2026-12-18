import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {kumaonSolarFestivalNote} from "../festival-public-scope.mjs";
const read=file=>JSON.parse(readFileSync(new URL("../data/festivals/"+file+".json",import.meta.url),"utf8"));
const pith={countryCode:"in",state:"उत्तराखंड",city:"पिथौरागढ़"};
const almora={countryCode:"IN",state:"Uttarakhand",city:"Almora"};
const delhi={countryCode:"in",state:"Delhi",city:"Delhi"};
test("Kumaon notes associate both historical and calculated Sankrantis without mutating the card",()=>{
  const expected=[["मकर","घुघुतिया"],["मीन","फूलदेई"],["मेष","बिखौती"],["कर्क","हरेला"],["सिंह","ओलगिया"],["कन्या","खतड़ुवा"]];
  const historic=[1,3,4,7,8,9].flatMap(month=>read("2026-"+String(month).padStart(2,"0")).events);
  for(const events of [historic,read("partial-2050").events]){
    for(const [sign,folk] of expected){
      const card=events.find(e=>e.title.startsWith(sign+" संक्रा"));
      assert.ok(card,sign);
      const before=JSON.stringify(card);
      for(const place of [pith,almora]){
        const note=kumaonSolarFestivalNote(card,place);
        assert.ok(note.includes(folk)&&note.includes("स्थानीय परम्परा"),note);
        assert.doesNotMatch(note,/\d|मुहूर्त|पुण्यकाल/);
      }
      for(const place of [delhi,{...pith,city:"Dehradun"},{...pith,countryCode:"np"},{}])
        assert.equal(kumaonSolarFestivalNote(card,place),"");
      assert.equal(JSON.stringify(card),before);
    }
  }
  assert.equal(kumaonSolarFestivalNote({title:"भिटौली"},pith),"");
  assert.equal(kumaonSolarFestivalNote({title:"मेष संक्रांति समीक्षा"},pith),"");
});
