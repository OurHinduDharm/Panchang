import test from "node:test";
import assert from "node:assert/strict";
import {personalStrength,taraBala,guruBala,chandraBala} from "../muhurta-engine/personal.mjs";
import {createMuhurtaEngine,activities} from "../muhurta-engine/index.mjs";
import {marriagePlacements,evaluateRow,annaprashanaAgeEligibility} from "../muhurta-engine/rules.mjs";
import {options} from "./muhurta-engine-helpers.mjs";
const engine=createMuhurtaEngine(options);

test("tara paryaya and old pada reading, including wrap",()=>{
  for(let natal=1;natal<=27;natal++)for(let n=1;n<=27;n++)for(let p=1;p<=4;p++){
    const star=(natal+n-2)%27+1;
    const t=taraBala(natal,star,p);
    const adverse=[3,5,7].includes(n)||n===12&&p===1||n===14&&p===4||n===16&&p===3;
    assert.equal(t.status,adverse?"unfavorable":[1,10,19].includes(n)?"janma":"favorable");
  }
  assert.throws(()=>taraBala(1,1,0));
});
test("distinct ritual guru-bala, puja, unfavorable override and D9 conflicts",()=>{
  const check=(birth,rashi,navamsha)=>guruBala(birth,{rashi,navamsha}).status;
  assert.equal(check(11,11,1),"puja");
  assert.equal(check(8,11,2),"unfavorable");
  assert.equal(check(8,11,9),"favorable");
  assert.equal(check(1,4,6),"favorable");
  assert.equal(check(1,2,1),"unfavorable");
  assert.equal(check(1,2,2),"conflict");
  assert.equal(check(7,11,5),"favorable");
  assert.throws(()=>check(13,1,1));
});
test("Shukla exceptions, Mercury exemption and malefic affliction",()=>{
  const g={moon:{rashi:2,navamsha:5,nature:"benefic"},sun:{rashi:9,nature:"malefic"},
    jupiter:{rashi:5,nature:"benefic"},mercury:{rashi:6,nature:"benefic"}};
  assert.equal(chandraBala(1,g,3).status,"favorable");
  assert.equal(chandraBala(1,g,17).status,"unfavorable");
  g.mars={rashi:6,nature:"malefic"};
  assert.deepEqual(chandraBala(1,g,3).transit.blockers,["mars"]);
  g.mars.rashi=8;
  assert.deepEqual(chandraBala(1,g,3).afflictions,["opposition"]);
});
test("no substitute janma data, invalid and contradictory inputs rejected",()=>{
  const s=engine.at(Date.UTC(2026,0,1));
  assert.equal(s.personal.guru,null);
  assert.equal(s.personal.tara,null);
  assert.throws(()=>personalStrength(s,{rashi:5,nakshatra:1}));
  assert.throws(()=>personalStrength(s,{rashi:0}));
});
test("marriage exceptions affect only the corresponding house defect",()=>{
  const g={venus:{house:6,rashi:6},mars:{house:8,rashi:4},moon:{house:12,rashi:10,navamsha:8},
    saturn:{house:12,rashi:10}};
  const r=marriagePlacements(g,1);
  assert.deepEqual(r.relieved,["venus-sixth","mars-eighth","moon-six-eight-twelve"]);
  assert.ok(r.failed.includes("saturn-twelfth"));
  assert.ok(r.failed.includes("mars-lagna-lord-eighth"),"lagna lord constraint survives");
});
test("day filters, bhadra relief, mandatory inputs and scoped exceptions",()=>{
  const day=engine.day("2026-12-14",{activity:"buy"});
  const r={...day.rows[0],guruPhase:"asta",shukraPhase:"bala"};
  const check=(activity,extra={})=>evaluateRow(r,{activity,...extra},day);
  assert.equal(check("vivaha").missing.includes("personal-guru-bala"),true);
  assert.deepEqual(check("shantika",{ritualScope:"naimittika-shanti"}).relieved,["guruPhase","shukraPhase"]);
  assert.ok(check("shantika",{ritualScope:"discretionary"}).failed.includes("guruPhase"));
  assert.ok(check("vrata-start",{ruleScope:"fixed-or-special"}).missing.includes("vrata-specific-vidhi"));
  assert.ok(!check("grihapraveshaDvandvabhaya",{restorationConfirmed:true,restorationCause:"fire"}).failed.some(x=>x.startsWith("guruPhase-")));
  assert.ok(check("grihapraveshaApoorva").failed.includes("guruPhase-asta"));
  assert.ok(!check("grihapraveshaSupoorva",{journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha"}).failed.includes("guruPhase-asta"));
  assert.ok(check("travel",{sameDayEntry:true}).missing.includes("destination-entry-muhurta"));
  assert.ok(check("buy",{require:["tara"]}).missing.includes("tara-context"));
  assert.throws(()=>check("buy",{require:["bogus"]}));
  const vishti={...r,limbs:{...r.limbs,karanaName:"विष्टि",karanaIndex:8},
    grahas:{...r.grahas,moon:{...r.grahas.moon,rashi:4}}};
  const dayDecision=evaluateRow(vishti,{activity:"buy"},day);
  assert.equal(dayDecision.bhadra.state,"conditional");
  assert.ok(dayDecision.missing.includes("bhadra-parihara-urgency-unconfirmed"));
  const nonEarth={...vishti,grahas:{...vishti.grahas,moon:{...vishti.grahas.moon,rashi:1}}};
  const residenceDecision=evaluateRow(nonEarth,{activity:"buy"},day);
  assert.equal(residenceDecision.bhadra.state,"unknown");
  assert.ok(residenceDecision.missing.includes("bhadra-residence-opinion-unresolved"));
  const night={...vishti,start:day.sunset,end:day.nextSunrise};
  assert.equal(evaluateRow(night,{activity:"buy"},day).bhadra.state,"avoid");
});
test("Annaprashana elective age months are explicit, sex-specific and fail closed",()=>{
  for(const [age,sex,status] of [[6,"boy","eligible"],[8,"boy","eligible"],[5,"boy","ineligible"],
    [7,"boy","ineligible"],[5,"girl","eligible"],[7,"girl","eligible"],[6,"girl","ineligible"],[12,"girl","ineligible"]])
    assert.equal(annaprashanaAgeEligibility({ageMonths:age,childSex:sex}).status,status);
  assert.equal(annaprashanaAgeEligibility({ageMonths:6}).status,"unresolved");
  assert.deepEqual(annaprashanaAgeEligibility({}).missing,["age-months","child-sex"]);
  assert.deepEqual(annaprashanaAgeEligibility({ageMonths:6}).missing,["child-sex"]);
  assert.equal(annaprashanaAgeEligibility({ageMonths:13,childSex:"boy"}).status,"unresolved");
  assert.deepEqual(annaprashanaAgeEligibility({ageRule:"grhya-primary"}).missing,["grhya-age-profile"]);
  assert.throws(()=>annaprashanaAgeEligibility({ageMonths:6,childSex:"boy",ageRule:"guess"}));
});
test("Annaprashana cannot match before birth-relative age eligibility is established",()=>{
  const day=engine.day("2026-12-14",{activity:"annaprashana"});
  const row=day.rows[0];
  const decision=evaluateRow(row,{activity:"annaprashana",timing:"grhya-primary",
    birth:{rashi:1,lagna:1}},day);
  assert.ok(decision.missing.includes("grhya-age-profile"));
  assert.notEqual(decision.status,"matched");
  assert.ok(decision.pending.includes("age-and-readiness"));
});
test("elective Annaprashana applies only the explicit MC age-month profile",()=>{
  const day=engine.day("2026-12-14",{activity:"annaprashana"});
  const row=day.rows[0];
  const eligible=evaluateRow(row,{activity:"annaprashana",timing:"elective",ageMonths:6,childSex:"boy",
    birth:{rashi:1,lagna:1}},day);
  assert.equal(eligible.ageEligibility.status,"eligible");
  assert.ok(!eligible.missing.includes("age-and-readiness"));
  assert.ok(!eligible.pending.includes("age-and-readiness"));
  assert.ok(eligible.pending.includes("benefic-malefic-group-scope"));
  assert.ok(eligible.pending.includes("historical-star-occupation"));
  const ineligible=evaluateRow(row,{activity:"annaprashana",timing:"elective",ageMonths:7,childSex:"boy",
    birth:{rashi:1,lagna:1}},day);
  assert.ok(ineligible.failed.includes("age-month-not-permitted"));
  assert.equal(ineligible.ageEligibility.status,"ineligible");
  assert.ok(!ineligible.pending.includes("age-and-readiness"));
  assert.ok(ineligible.pending.includes("benefic-malefic-group-scope"));
  assert.ok(ineligible.pending.includes("historical-star-occupation"));
});
test("every activity produces explained partitions including missing inputs",()=>{
  for(const activity of activities){
    const r=engine.day("2026-12-14",{activity});
    assert.ok(r.rows.every(p=>p.decision.source&&p.decision.status));
    for(const w of r.windows)assert.ok(r.rows.filter(p=>p.end>w.start&&p.start<w.end)
      .every(p=>!p.decision.failed.length&&!p.decision.missing.length));
    if(activity==="annaprashana")assert.ok(r.parts.lagnaPada.length>100);
  }
});
test("range search retains unavailability and clips windows to daylight",async()=>{
  const r=await engine.search({mode:"day",date:"2026-12-14"},{activity:"buy"});
  assert.ok(r.matches.length);
  assert.equal(r.status,"partial");
  assert.ok(r.unresolved.length);
  const first=await engine.search({mode:"day",date:"2026-12-14"},{activity:"buy"},
    {firstOnly:true,after:Date.parse("2026-12-14T00:00:00Z")});
  assert.equal(first.nextStatus,r.unresolved[0].start<r.matches[0].start?"unresolved":"found");
  const day=engine.day("2026-12-14",{activity:"buy"});
  assert.ok(r.matches.every(w=>w.start>=day.sunrise&&w.end<=day.sunset));
  const partial=await engine.search({mode:"day",date:"2026-12-14"},{activity:"buy",require:["tara"]});
  assert.deepEqual(partial.unavailableDates,["2026-12-14"]);
});
test("vivaha D9 exception has precise edges, upanayana excludes last third of daylight",()=>{
  const v=engine.day("2026-12-14",{activity:"vivaha",birth:{rashi:1}});
  assert.ok(v.rows.some(r=>r.decision.relieved.includes("vargottama-last-navamsha")));
  assert.ok(v.rows.some(r=>r.decision.failed.includes("last-navamsha")));
  for(const row of v.rows){
    const lagna=engine.at(row.end-1,{detail:false}).lagna;
    assert.equal(lagna.navamshaRashi,row.lagna.navamshaRashi);
  }
  const u=engine.day("2026-12-14",{activity:"upanayana"});
  assert.ok(u.rows.find(r=>r.start===u.aparahna).decision.failed.includes("aparahna"));
  assert.ok(!u.rows.find(r=>r.end===u.aparahna).decision.failed.includes("aparahna"));
});
test("MC month type and tithi conditions use the actual lunation and sunrise day",()=>{
  const adhika=engine.day("2026-05-25",{activity:"vrata-start",ruleScope:"general-discretionary",targetTithi:8});
  assert.equal(adhika.rows[0].calendar.masa.kind,"adhika");
  assert.equal(adhika.rows[0].calendar.masa.month,"jyeshtha");
  assert.ok(adhika.rows.every(r=>r.decision.failed.includes("monthKind")));
  const dec=engine.day("2026-12-23",{activity:"namakarana"});
  assert.equal(dec.rows[0].calendar.masa.month,"margashirsha");
  assert.equal(dec.tithis.length,3);
  assert.deepEqual(dec.tithis.map(t=>t.kshaya),[false,true,false]);
  assert.ok(dec.rows.filter(r=>r.calendar.kshaya).every(r=>r.decision.failed.includes("tithi-kshaya")));
});
test("Mahapata remains distinct from the nitya yoga and carries across midnight",()=>{
  const day=engine.day("2026-11-02",{activity:"namakarana"});
  const [pata]=day.contacts;
  assert.equal(pata.type,"Vaidhriti");
  assert.ok(Math.abs(pata.start-1793630814000)<60000&&Math.abs(pata.end-1793646585000)<60000);
  const active=day.rows.find(r=>r.start===pata.start);
  assert.ok(active.decision.failed.includes("mahapata-Vaidhriti"));
  assert.equal(day.rows.find(r=>r.start===pata.end).calendar.mahapata,null);
  assert.ok(!engine.day("2026-11-02",{activity:"vrata-start",ruleScope:"fixed-or-special"}).rows
    .some(r=>r.decision.failed.includes("mahapata-Vaidhriti")));
});
test("a vriddhi tithi is identified on all three sunrise days but no neighbours",()=>{
  for(const date of ["2026-12-08","2026-12-09","2026-12-10"]){
    const day=engine.day(date,{activity:"namakarana"});
    assert.ok(day.tithis.some(t=>t.vriddhi));
    for(const r of day.rows)assert.equal(r.decision.failed.includes("tithi-vriddhi"),r.tithi===0);
  }
  const ordinary=engine.day("2026-12-14",{activity:"annaprashana"});
  assert.ok(ordinary.rows.every(r=>!r.decision.failed.includes("tithi-kshaya")));
});

test("unresolved conditions are never substituted by an invented prohibition or approval",()=>{
  const day=engine.day("2026-12-14",{activity:"vrata-start",ruleScope:"general-discretionary"});
  for(const {decision} of day.rows){
    assert.ok(decision.missing.includes("target-tithi"));
    assert.ok(!decision.failed.includes("outside-target-tithi"));
  }
  const r=day.rows[0];
  const g={...r.grahas,moon:{...r.grahas.moon,nature:"uncertain"}};
  for(const activity of ["vivaha","annaprashana","upanayana","grihapraveshaApoorva"])
    assert.ok(evaluateRow({...r,grahas:g},{activity},day).missing.includes("graha-nature"));
  const star=evaluateRow({...r,nakshatra:3},{activity:"buy"},day);
  assert.ok(star.missing.includes("buy-star-not-specified"));
  assert.ok(!star.failed.some(k=>k.startsWith("buy-")));
});

test("Annaprashana does not turn unresolved or unsupported readings into hard blockers",()=>{
  const day=engine.day("2026-12-14",{activity:"annaprashana"});
  const base=day.rows[0];
  const request={activity:"annaprashana",timing:"elective",ageMonths:6,childSex:"boy",
    birth:{rashi:1,lagna:1}};
  const darkPaksha=evaluateRow({...base,limbs:{...base.limbs,tithi:20},
    grahas:{...base.grahas,moon:{...base.grahas.moon,house:2}}},request,day);
  assert.ok(!darkPaksha.failed.includes("krishna"));
  const moonFirst=evaluateRow({...base,
    grahas:{...base.grahas,moon:{...base.grahas.moon,house:1,nature:"benefic"}}},request,day);
  assert.ok(moonFirst.failed.includes("moon-inauspicious-house"));
  assert.ok(!moonFirst.missing.includes("full-moon-lagna-exception"));
  const tenthOccupied=evaluateRow({...base,
    grahas:{...base.grahas,jupiter:{...base.grahas.jupiter,house:10}}},request,day);
  assert.ok(tenthOccupied.failed.includes("occupied-tenth"));
  assert.ok(!tenthOccupied.missing.includes("tenth-house-purity-scope"));
  assert.equal(tenthOccupied.placementMatches.jupiter,false,
    "the tenth house is excluded from the kendra placement list when kha-shuddhi applies");
  const tenthClearGrahas=Object.fromEntries(Object.entries(base.grahas).map(([name,p])=>
    [name,{...p,house:p.house===10?9:p.house}]));
  assert.ok(Object.values(tenthClearGrahas).every(p=>p.house!==10));
  const tenthClear=evaluateRow({...base,grahas:tenthClearGrahas},request,day);
  assert.ok(!tenthClear.missing.includes("tenth-house-purity-scope"));
  assert.ok(!tenthClear.failed.includes("occupied-tenth"));
  assert.ok(!tenthOccupied.failed.includes("occupied-tenth"));
  assert.equal(tenthOccupied.placementMatches.jupiter,true,"benefic in the tenth is a kendra placement; kha-shuddhi remains separately unresolved");
});
