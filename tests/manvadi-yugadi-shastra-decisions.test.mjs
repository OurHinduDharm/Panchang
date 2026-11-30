import test from "node:test";
import assert from "node:assert/strict";
import {
  krishnaManvadiHypotheses,
  yugadiSlots,
  yugadiShraddhaWindows
} from "../manvadi-observances.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";

test("Yugadi name mapping follows mutually corroborating primary texts, not the transcription",()=>{
  const expected=[
    ["vaishakha-shukla-tritiya","वैशाख",2,"त्रेतायुग"],
    ["kartika-shukla-navami","कार्तिक",8,"कृतयुग (सत्ययुग)"],
    ["ashwina-krishna-trayodashi","आश्विन",27,"कलियुग"],
    ["phalguna-krishna-amavasya","फाल्गुन",29,"द्वापरयुग"]
  ];
  assert.deepEqual(yugadiSlots.map(slot=>[
    slot.id,slot.month,slot.index,slot.scripturalNameEvidence.name
  ]),expected);
  for(const slot of yugadiSlots.slice(0,3)){
    assert.equal(slot.scripturalNameEvidence.status,"explicit-source-agreement");
    assert.ok(slot.scripturalNameEvidence.sources.length>=2);
  }
  assert.equal(yugadiSlots[3].scripturalNameEvidence.status,
    "supported-default-with-explicit-kalpa-variant");
  assert.ok(yugadiSlots[3].scripturalNameEvidence.sources.some(
    source=>source.reference.includes("Narada Samhita")));
  assert.ok(yugadiSlots.every(slot=>slot.existingName!==slot.printedName));
});

test("Magha Purnima Kali and Magha Amavasya Dvapara remain distinct kalpa readings",()=>{
  const fullMoonSources=yugadiSlots[3].scripturalNameEvidence.sources;
  assert.ok(fullMoonSources.some(source=>source.reference.includes("Bhavishya Purana")));
  assert.equal(yugadiSlots[3].month,"फाल्गुन");
  assert.equal(yugadiSlots[3].literalMonth,"माघ");
  // The Purnima/Kali reading is deliberately not collapsed into this slot.
  assert.equal(yugadiSlots[3].scripturalNameEvidence.name,"द्वापरयुग");
});

test("Krishna Manvadi tithis follow independent Purana/nibandha witnesses; Manu names remain unresolved",()=>{
  const entries=krishnaManvadiHypotheses;
  assert.ok(entries.some(([source,name,month,index])=>
    source==="muhurta-chintamani-amanta-converted"&&index===22&&month==="भाद्रपद"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="muhurta-chintamani-amanta-converted"&&index===29&&month==="भाद्रपद"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="dharmasindhu-amanta-converted"&&index===29&&month==="चैत्र"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="dharmasindhu-already-purnimanta"&&index===29&&month==="फाल्गुन"));
  assert.ok(entries.some(([source])=>source==="printed-amanta-converted"));
});

test("Yugadi shraddha uses the source's ghati intervals, separate from general tithi observance windows",()=>{
  assert.deepEqual(yugadiShraddhaWindows.shukla,{from:13/30,to:16/30,id:"shukla-13th-to-16th-ghati"});
  assert.deepEqual(yugadiShraddhaWindows.krishna,{from:16/30,to:19/30,id:"krishna-16th-to-19th-ghati"});
  assert.equal(yugadiShraddhaWindows.shukla.to-yugadiShraddhaWindows.shukla.from,3/30);
  assert.equal(yugadiShraddhaWindows.krishna.to-yugadiShraddhaWindows.krishna.from,3/30);
});

const nextDate=date=>new Date(Date.parse(date+"T00:00:00Z")+86400000).toISOString().slice(0,10);
const at=(date,hour)=>date+"T"+String(hour).padStart(2,"0")+":00:00.000Z";
function day(date,rows,masa="वैशाख"){
  return {
    date,masa,sunriseMasa:masa,
    sunrise:at(date,0),sunset:at(date,12),
    tithis:rows.map(([index,start,end])=>({
      index,startTime:start,endTime:end
    }))
  };
}
function partition(date,slices){
  let cursor=at(date,0);
  return slices.map(([index,endHour])=>{
    const row=[index,cursor,at(date,endHour)];
    cursor=row[2];
    return row;
  }).concat([[slices.at(-1)[0],cursor,at(nextDate(date),0)]].slice(slices.at(-1)[1]===24?1:0));
}

const windowForDay=day=>{
  const sunrise=Date.parse(day.sunrise),sunset=Date.parse(day.sunset);
  return [sunrise,sunrise+(sunset-sunrise)/2];
};

test("tithi beginning after sunrise is not missed: ksaya-at-sunrise does not mean absent tithi",()=>{
  const d0="2030-05-01",d1="2030-05-02",d2="2030-05-03",d3="2030-05-04";
  const days=[
    day(d0,[[1,at(d0,0),at(d1,0)]]),
    day(d1,[[1,at(d1,0),at(d1,5)],[2,at(d1,5),at(d1,7)],[3,at(d1,7),at(d2,0)]]),
    day(d2,[[3,at(d2,0),at(d3,0)]]),
    day(d3,[[3,at(d3,0),at("2030-05-05",0)]])
  ];
  const rows=reviewTithiWindowCycles(days,[["test-yugadi","वैशाख",2]],windowForDay,"purvahna");
  assert.equal(rows.length,1);
  assert.equal(rows[0].selectedDate,d1);
  assert.equal(rows[0].windows.length,1);
  assert.equal(Date.parse(rows[0].windows[0].end)-Date.parse(rows[0].windows[0].start),3600000);
});

test("a tithi outside both sunrise and the selected Purvahna is not substituted by sunrise fallback",()=>{
  const d0="2030-05-01",d1="2030-05-02",d2="2030-05-03",d3="2030-05-04";
  const days=[
    day(d0,[[1,at(d0,0),at(d1,0)]]),
    day(d1,[[1,at(d1,0),at(d1,6)],[2,at(d1,6),at(d1,7)],[3,at(d1,7),at(d2,0)]]),
    day(d2,[[3,at(d2,0),at(d3,0)]]),
    day(d3,[[3,at(d3,0),at("2030-05-05",0)]])
  ];
  const rows=reviewTithiWindowCycles(days,[["test-yugadi","वैशाख",2]],windowForDay,"purvahna");
  assert.equal(rows.length,1);
  assert.equal(rows[0].selectedDate,null);
  assert.equal(rows[0].reason,"no-purvahna-overlap");
  assert.deepEqual(rows[0].windows,[]);
});

test("a tithi at two consecutive sunrises (vriddhi) produces two intervals and no automatic date",()=>{
  const d0="2030-05-01",d1="2030-05-02",d2="2030-05-03",d3="2030-05-04";
  const days=[
    day(d0,[[1,at(d0,0),at(d1,0)]]),
    day(d1,[[2,at(d1,0),at(d2,0)]]),
    day(d2,[[2,at(d2,0),at(d2,5)],[3,at(d2,5),at(d3,0)]]),
    day(d3,[[3,at(d3,0),at("2030-05-05",0)]])
  ];
  const rows=reviewTithiWindowCycles(days,[["test-yugadi","वैशाख",2]],windowForDay,"purvahna");
  assert.equal(rows.length,1);
  assert.equal(rows[0].selectedDate,null);
  assert.equal(rows[0].reason,"two-purvahna-overlaps");
  assert.deepEqual(rows[0].windows.map(window=>window.date),[d1,d2]);
});
