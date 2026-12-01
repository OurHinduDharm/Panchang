import test from "node:test";
import assert from "node:assert/strict";
import {
  selectManvadiShraddhaDate,
  actualAmantaMonthForKrishnaCycle,
  preferredKrishnaManvadiShraddha,
  krishnaManvadiHypotheses,
  krishnaManvadiSourceWitnesses,
  krishnaManvadiNameTraditions,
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

test("Krishna Manvadi source-month hypotheses stay separate from Manu-name linkage evidence",()=>{
  const entries=krishnaManvadiHypotheses;
  assert.ok(entries.some(([source,name,month,index])=>
    source==="muhurta-chintamani-shravana-source-normalized"&&index===22&&month==="भाद्रपद"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="muhurta-chintamani-shravana-source-normalized"&&index===29&&month==="भाद्रपद"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="narada-shravana-shukladi-normalized"&&index===29&&month==="भाद्रपद"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="narada-phalguna-shukladi-normalized"&&index===29&&month==="चैत्र"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="dharmasindhu-shukladi-normalized"&&index===29&&month==="चैत्र"));
  assert.ok(entries.some(([source,name,month,index])=>
    source==="dharmasindhu-text-direct"&&index===29&&month==="फाल्गुन"));
  assert.ok(entries.some(([source])=>source==="printed-amanta-converted"));
});

test("Krishna Manvadi Amavasya disagreement is preserved as two primary-source readings",()=>{
  const phalguna=krishnaManvadiSourceWitnesses.filter(row=>row.reading==="phalguna-amavasya");
  const shravana=krishnaManvadiSourceWitnesses.filter(row=>row.reading==="shravana-amavasya");
  assert.ok(phalguna.some(row=>row.source.startsWith("Dharmasindhu")));
  assert.ok(phalguna.some(row=>row.source.startsWith("Matsya Purana")));
  assert.ok(phalguna.some(row=>row.source.includes("Narada Purana, Purvabhaga")));
  assert.ok(shravana.some(row=>row.source.startsWith("Narada Samhita")));
  assert.ok(shravana.some(row=>row.source.includes("Narada Purana 56.151")));
  assert.ok(shravana.some(row=>row.source.startsWith("Muhurta Chintamani")));
  assert.ok(phalguna.every(row=>row.tithiIndex===29));
  assert.ok(shravana.every(row=>row.tithiIndex===29));
  const naradaPhalguna=phalguna.find(row=>row.id==="narada-purana-purvabhaga-phalguna-amavasya");
  const naradaShravana=shravana.find(row=>row.id==="narada-purana-uttarabhaga-shravana-amavasya");
  assert.equal(naradaPhalguna.normalizedPurnimantaMonth,"चैत्र");
  assert.match(naradaPhalguna.monthConvention,/Shukladi inferred/);
  assert.equal(naradaPhalguna.normalizationStatus,"parallel-reading-inference-review-only");
  assert.equal(naradaShravana.normalizedPurnimantaMonth,"भाद्रपद");
  assert.match(naradaShravana.monthConvention,/Shukladi reckoning/);
  assert.ok(phalguna.some(row=>row.normalizedPurnimantaMonth==="चैत्र"));
  assert.ok(shravana.some(row=>row.normalizedPurnimantaMonth==="भाद्रपद"));
});

test("Narada and Matsya month labels for Krishna Ashtami describe one Janmashtami interval",()=>{
  const row=krishnaManvadiSourceWitnesses.find(
    item=>item.id==="narada-matsya-ashtami-month-equivalence");
  assert.equal(row.tithiIndex,22);
  assert.equal(row.normalizedPurnimantaMonth,"भाद्रपद");
  assert.match(row.text,/नभस्ये/);
  assert.match(row.text,/श्रावणस्याष्टमी/);
});

test("13th/14th Manu names have explicit Purana traditions but only ordinal-inferred tithi links",()=>{
  const [thirteenth,fourteenth]=krishnaManvadiNameTraditions;
  assert.equal(thirteenth.manuNumber,13);
  assert.equal(thirteenth.tithiIndex,29);
  assert.deepEqual(thirteenth.candidateNames.map(row=>row.name),["रौच्य","देवसावर्णि"]);
  assert.ok(thirteenth.candidateNames.some(row=>row.reference==="Vishnu Purana 3.2.37"));
  assert.ok(thirteenth.candidateNames.some(row=>row.reference==="Bhagavata Purana 8.13.30"));
  assert.equal(fourteenth.manuNumber,14);
  assert.equal(fourteenth.tithiIndex,22);
  assert.deepEqual(fourteenth.candidateNames.map(row=>row.name),["भौत्य","इन्द्रसावर्णि"]);
  assert.ok(fourteenth.candidateNames.some(row=>row.reference==="Vishnu Purana 3.2.42"));
  assert.ok(fourteenth.candidateNames.some(row=>row.reference==="Bhagavata Purana 8.13.33"));
  assert.equal(thirteenth.normalizedPurnimantaMonth,fourteenth.normalizedPurnimantaMonth);
  assert.equal(thirteenth.tithiDescription,"भाद्रपद कृष्ण अमावस्या");
  assert.equal(fourteenth.tithiDescription,"भाद्रपद कृष्ण अष्टमी");
  assert.equal(thirteenth.displayName,"रौच्य / देवसावर्णि");
  assert.equal(fourteenth.displayName,"भौत्य / इन्द्रसावर्णि");
  assert.ok(krishnaManvadiNameTraditions.every(row=>
    row.namePresentation==="same-ordinal-and-tithi-tradition-variants-not-synonym-claim"));
  assert.ok(krishnaManvadiNameTraditions.every(row=>row.status==="ordinal-tithi-link-inference-review-only"));
});

test("Yugadi shraddha uses the source's ghati intervals, separate from general tithi observance windows",()=>{
  assert.deepEqual(yugadiShraddhaWindows.shukla,{from:13/30,to:16/30,id:"shukla-13th-to-16th-ghati"});
  assert.deepEqual(yugadiShraddhaWindows.krishna,{from:16/30,to:19/30,id:"krishna-16th-to-19th-ghati"});
  assert.ok(Math.abs((yugadiShraddhaWindows.shukla.to-yugadiShraddhaWindows.shukla.from)-(3/30))<1e-12);
  assert.ok(Math.abs((yugadiShraddhaWindows.krishna.to-yugadiShraddhaWindows.krishna.from)-(3/30))<1e-12);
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


test("Manvadi dana-shraddha selects the later covered day, not greater duration or upavasa precedence",()=>{
  const early={date:"2030-04-05",start:"2030-04-05T01:00:00Z",end:"2030-04-05T06:00:00Z"};
  const late={date:"2030-04-06",start:"2030-04-06T01:00:00Z",end:"2030-04-06T01:01:00Z"};
  for(const window of ["purvahna","aparahna"]){
    for(const monthKind of ["regular","adhika"]){
      const base={monthKind,reason:"two-"+window+"-overlaps",windows:[early,late],
        publishable:false,selectedDate:null};
      const result=selectManvadiShraddhaDate(base,window);
      assert.equal(result.shraddhaCandidateDate,late.date);
      assert.equal(result.shraddhaDecision,"later-of-two-covered-ritual-windows");
      assert.equal(result.upavasaCandidateDate,early.date);
      assert.match(result.upavasaNote,/उपवास के लिए पूर्व दिन.*ग्राह्य है। अतः यदि इस मन्वादि पर उपवास करना हो/);
      assert.ok(result.upavasaNote.includes(early.date));
      assert.equal(base.selectedDate,null);
      assert.equal(selectManvadiShraddhaDate({...base,windows:[early],reason:"unique-"+window+"-overlap"},window).upavasaNote,null);
      assert.equal(base.publishable,false);
      assert.equal(selectManvadiShraddhaDate({...base,windows:[early],
        reason:"unique-"+window+"-overlap"},window).shraddhaCandidateDate,early.date);
      assert.equal(selectManvadiShraddhaDate({...base,windows:[late],
        reason:"unique-"+window+"-overlap"},window).shraddhaCandidateDate,late.date);
      for(const invalid of [
        {...base,reason:"incomplete-cycle"},
        {...base,monthKind:null},
        {...base,reason:"month-unconfirmed"},
        {...base,reason:"no-"+window+"-overlap",windows:[]},
        {...base,windows:[early,{...late,date:"2030-04-07"}]},
        {...base,windows:[late,early]},
        {...base,windows:[early,{...late,end:late.start}]}
      ]) {
        const pending=selectManvadiShraddhaDate(invalid,window);
        assert.equal(pending.shraddhaCandidateDate,null);
        assert.equal(pending.upavasaCandidateDate,null);
        assert.equal(pending.upavasaNote,null);
      }
    }
  }
});


// Synthetic continuous lunations, not a claim about Gregorian ephemerides.
// Both halves of an intercalary Amanta month can carry the same Purnimanta
// label; the regular source lunation's Krishna half can carry the next label.
function amantaFixture(sourceMonth,nextMonth){
  let date="2040-01-01";
  const days=[];
  function append(index,masa){
    const next=nextDate(date);
    days.push(day(date,[[index,at(date,0),at(next,0)]],masa));
    date=next;
  }
  append(29,sourceMonth);
  for(const [shukla,krishna] of [
    ["अधिक "+sourceMonth,"अधिक "+sourceMonth],
    [sourceMonth,nextMonth],
    ["अधिक "+nextMonth,"अधिक "+nextMonth]
  ]){
    for(let index=0;index<30;index++)append(index,index<15?shukla:krishna);
  }
  append(0,nextMonth);
  append(1,nextMonth);
  return days;
}

test("actual Amanta source-month selection retains genuine adhika and regular occurrences, excludes adjacent false ones",()=>{
  for(const [source,next,index,id] of [
    ["श्रावण","भाद्रपद",22,"bhadrapada-krishna-ashtami"],
    ["फाल्गुन","चैत्र",29,"chaitra-krishna-amavasya"]
  ]){
    const days=amantaFixture(source,next);
    const rows=preferredKrishnaManvadiShraddha(days).filter(r=>r.id===id);
    assert.equal(rows.length,2);
    assert.deepEqual(rows.map(r=>r.monthKind),["adhika","regular"]);
    assert.deepEqual(rows.map(r=>r.month),[source,next]);
    assert.deepEqual(rows.map(r=>r.sourceMonth),["अधिक "+source+" (अमान्त)",source+" (अमान्त)"]);
    assert.deepEqual(rows.map(r=>r.candidateDate),[days[1+index].date,days[31+index].date]);
    assert.ok(rows.every(r=>!r.publishable&&r.selectedDate===null));
    assert.ok(!rows.some(r=>r.candidateDate===days[61+index].date));
    const missing=days.filter((_,i)=>i!==5);
    assert.ok(!preferredKrishnaManvadiShraddha(missing).some(r=>r.id===id&&r.monthKind==="adhika"));
    assert.equal(actualAmantaMonthForKrishnaCycle(days.slice(8),{index,firstEvidenceDate:days[1+index].date}),null);
    const contradictory=days.map((d,i)=>i===5?{...d,masa:"अन्य मास",sunriseMasa:"अन्य मास"}:d);
    assert.equal(actualAmantaMonthForKrishnaCycle(contradictory,{index,firstEvidenceDate:days[1+index].date}),null);
  }
});
