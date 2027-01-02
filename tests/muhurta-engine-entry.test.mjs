import test from "node:test";
import assert from "node:assert/strict";
import {grihaPraveshaScreen,grihaPraveshaActivities,grihaPraveshaSourceChecks,cyclicNakshatraDistance,grihaPraveshaDirectionChecks,grihaPraveshaScanWitness,grihaPraveshaMoonFromLagnaCheck,grihaPraveshaDoorNakshatraCheck} from "../muhurta-engine/griha-pravesha.mjs";
import {createMuhurtaEngine} from "../muhurta-engine/index.mjs";
import {vidyarambhaSankrantiEvidence} from "../muhurta-engine/vidyarambha-sankranti.mjs";
import {vidyarambhaTrimuhurtaEvidence} from "../muhurta-engine/vidyarambha-trimuhurta.mjs";
import {isPublicMuhurtaActivity} from "../shubh-muhurta-categories.mjs";
import {options} from "./muhurta-engine-helpers.mjs";

const baseRow=()=>({
  tithi:0,
  nakshatra:0,
  lagna:{rashi:5,navamshaRashi:5},
  grahas:{sun:{rashi:10,nakshatra:1,abhijit:false},moon:{rashi:5,nakshatra:1,abhijit:false,house:2}},
  calendar:{masa:{month:"magha",kind:"ordinary"}},
  guruPhase:"clear",
  shukraPhase:"clear"
});

test("three independent Griha Pravesha types are explicit and no legacy default remains",()=>{
  assert.deepEqual(grihaPraveshaActivities,[
    "grihapraveshaApoorva","grihapraveshaSupoorva","grihapraveshaDvandvabhaya"
  ]);
  for(const activity of grihaPraveshaActivities)assert.equal(isPublicMuhurtaActivity(activity),false);
  assert.throws(()=>grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaNew"}));
  assert.throws(()=>grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaRestored"}));
});

test("all three types retain common tri-vidha rikta and Amavasya prohibitions",()=>{
  for(const activity of grihaPraveshaActivities){
    const rikta=grihaPraveshaScreen({...baseRow(),tithi:3},{activity,
      journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha",
      restorationConfirmed:true,restorationCause:"fire"});
    assert.ok(rikta.failed.includes("rikta-tithi"),activity);
    const amavasya=grihaPraveshaScreen({...baseRow(),tithi:29},{activity,
      journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha",
      restorationConfirmed:true,restorationCause:"fire"});
    assert.ok(amavasya.failed.includes("amavasya"),activity);
  }
});

test("Apoorva requires its own lunar month, Uttarayana and Guru-Shukra phase checks",()=>{
  const ok=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaApoorva"});
  assert.equal(ok.profile.kalashuddhi,"required");
  assert.ok(ok.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));
  assert.ok(ok.pending.includes("other-kalashuddhi-components-balya-vardhya-and-year"));
  const mediumMonth=grihaPraveshaScreen({...baseRow(),calendar:{masa:{month:"kartika"}}},{activity:"grihapraveshaApoorva"});
  assert.equal(mediumMonth.profile.apoorvaMonth.status,"medium-necessity-confirmation-required");
  assert.ok(mediumMonth.missing.includes("apoorva-medium-month-necessity-confirmation"));
  assert.ok(!mediumMonth.failed.includes("apoorva-month-generally-prohibited"));
  const confirmedMedium=grihaPraveshaScreen({...baseRow(),calendar:{masa:{month:"margashirsha"}}},
    {activity:"grihapraveshaApoorva",monthNecessityConfirmed:true});
  assert.equal(confirmedMedium.profile.apoorvaMonth.status,"medium-necessity-confirmed");
  const unnecessaryMedium=grihaPraveshaScreen({...baseRow(),calendar:{masa:{month:"kartika"}}},
    {activity:"grihapraveshaApoorva",monthNecessityConfirmed:false});
  assert.ok(unnecessaryMedium.failed.includes("apoorva-medium-month-without-necessity"));
  const prohibitedMonth=grihaPraveshaScreen({...baseRow(),calendar:{masa:{month:"chaitra"}}},
    {activity:"grihapraveshaApoorva"});
  assert.ok(prohibitedMonth.failed.includes("apoorva-month-generally-prohibited"));
  const unclassifiedMonth=grihaPraveshaScreen({...baseRow(),calendar:{masa:{month:"ashvina"}}},
    {activity:"grihapraveshaApoorva"});
  assert.ok(unclassifiedMonth.missing.includes("apoorva-month-source-classification"));
  assert.throws(()=>grihaPraveshaScreen({...baseRow(),calendar:{masa:{month:"kartika"}}},
    {activity:"grihapraveshaApoorva",monthNecessityConfirmed:"yes"}));
  const badAyana=grihaPraveshaScreen({...baseRow(),grahas:{sun:{rashi:4}}},{activity:"grihapraveshaApoorva"});
  assert.ok(badAyana.failed.includes("uttarayana"));
  const badPhase=grihaPraveshaScreen({...baseRow(),guruPhase:"asta"},{activity:"grihapraveshaApoorva"});
  assert.ok(badPhase.failed.includes("guruPhase-asta"));
});

test("Supoorva requires an explicit return and an explicit Vasistha/Narada choice",()=>{
  const undecided=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaSupoorva"});
  assert.ok(undecided.missing.includes("journey-return-confirmation"));
  assert.ok(undecided.missing.includes("kalashuddhi-tradition-choice"));
  const unconfirmed=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaSupoorva",kalashuddhiTradition:"vasistha"});
  assert.ok(unconfirmed.missing.includes("journey-return-confirmation"));
  assert.equal(unconfirmed.profile.kalashuddhiExemption,undefined);
  const vasistha=grihaPraveshaScreen({...baseRow(),guruPhase:"asta"},{activity:"grihapraveshaSupoorva",
    journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha"});
  assert.equal(vasistha.profile.kalashuddhiExemption,"Vasistha");
  assert.ok(!vasistha.failed.includes("guruPhase-asta"));
  const narada=grihaPraveshaScreen({...baseRow(),guruPhase:"asta"},{activity:"grihapraveshaSupoorva",
    journeyReturnConfirmed:true,kalashuddhiTradition:"narada"});
  assert.ok(narada.failed.includes("guruPhase-asta"));
  assert.throws(()=>grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaSupoorva",
    journeyReturnConfirmed:true,kalashuddhiTradition:"default"}));
});

test("Dvandvabhaya is limited to calamity restoration and exempts kalashuddhi",()=>{
  const missing=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaDvandvabhaya"});
  assert.ok(missing.missing.includes("calamity-restoration-confirmation"));
  assert.ok(missing.missing.includes("restoration-cause"));
  assert.equal(missing.profile.kalashuddhi,"requires-confirmed-dvandvabhaya-scope");
  const valid=grihaPraveshaScreen({...baseRow(),guruPhase:"asta",shukraPhase:"bala"},{activity:"grihapraveshaDvandvabhaya",
    restorationConfirmed:true,restorationCause:"fire"});
  assert.equal(valid.profile.kalashuddhi,"exempt-under-vasistha");
  assert.equal(valid.profile.guruShukraAndOtherKaladoshaExemption,true);
  assert.ok(!valid.failed.some(x=>x.startsWith("guruPhase-")||x.startsWith("shukraPhase-")));
  const ordinary=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaDvandvabhaya",
    restorationConfirmed:true,restorationCause:"ordinary-renovation"});
  assert.ok(ordinary.failed.includes("ordinary-renovation-is-not-dvandvabhaya"));
  assert.notEqual(ordinary.profile.kalashuddhi,"exempt-under-vasistha");
  const unknown=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaDvandvabhaya",
    restorationConfirmed:true,restorationCause:"other-calamity"});
  assert.ok(unknown.missing.includes("other-calamity-source-scope"));
});

test("engine integration keeps all three research profiles unresolved, never public-approved",()=>{
  const engine=createMuhurtaEngine(options);
  const requests=[
    {activity:"grihapraveshaApoorva"},
    {activity:"grihapraveshaSupoorva",journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha"},
    {activity:"grihapraveshaDvandvabhaya",restorationConfirmed:true,restorationCause:"fire"}
  ];
  for(const request of requests){
    const day=engine.day("2027-03-04",request);
    assert.equal(day.activity,request.activity);
    assert.equal(day.windows.length,0);
    assert.ok(day.unresolved.length>0);
    assert.ok(day.pending.includes("auspicious-lagna-definition"));
    for(const row of day.rows){
      assert.equal(row.decision.status==="matched",false);
      assert.ok(row.decision.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));
      assert.equal(row.decision.grihaPravesha.type,request.activity);
      assert.equal(row.decision.ritual.vastuPujaRequired,true);
      assert.ok(!row.decision.failed.some(x=>x.startsWith("door-")||x.startsWith("kalasha-")||
        x==="entry-moon"||x.startsWith("occupied-")||x.startsWith("eighth-from-")));
    }
  }
});


test("Dharmasindhu Vrisha Vastu and Ghata Chakra remain distinct source checks",()=>{
  const row={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:5,nakshatra:4,abhijit:false,house:4}
  }};
  const checks=grihaPraveshaSourceChecks(row).dharmasindhu1888;
  assert.equal(checks.vrishaVastu.fourFourFive.distance,4);
  assert.equal(checks.vrishaVastu.fourFourFive.status,"excluded-by-this-cycle");
  assert.equal(checks.vrishaVastu.sevenElevenTen.status,"excluded-by-this-cycle");
  assert.equal(checks.vrishaVastu.sevenElevenTen.useForPravesha,false);
  assert.equal(checks.vrishaVastu.fourFourFive.useForPravesha,true);
  assert.equal(checks.ghataChakra.useForPravesha,true);
  assert.equal(checks.ghataChakra.distance,4);
  assert.equal(checks.ghataChakra.status,"excluded-by-this-cycle");
  assert.deepEqual(checks.vrishaVastu.fourFourFive.blockedRanges,[[4,7],[15,18],[23,27]]);
  assert.deepEqual(checks.ghataChakra.blockedRanges,[[1,5],[14,21]]);
  assert.equal(checks.ghataChakra.sector,"पूर्व");
  assert.equal(checks.ghataChakra.outcome,"उद्वास/चिन्ता");
  assert.equal(cyclicNakshatraDistance(27,1,27),2);
  assert.equal(cyclicNakshatraDistance(0,1,27),null);
});

test("Dharmasindhu 28-star variant inserts Abhijit after Uttara Ashadha",()=>{
  const row={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:10,nakshatra:22,abhijit:false,house:2}
  }};
  const check=grihaPraveshaSourceChecks(row).dharmasindhu1888.vrishaVastu.sevenElevenTen;
  assert.equal(check.distance,23);
  assert.equal(check.status,"excluded-by-this-cycle");
  const middle={...row,grahas:{...row.grahas,moon:{...row.grahas.moon,nakshatra:8,abhijit:false}}};
  assert.equal(grihaPraveshaSourceChecks(middle).dharmasindhu1888.vrishaVastu.sevenElevenTen.status,
    "not-excluded-by-this-cycle");
  const withAbhijit={...row,grahas:{...row.grahas,moon:{...row.grahas.moon,nakshatra:21,abhijit:true}}};
  const abhijitCheck=grihaPraveshaSourceChecks(withAbhijit).dharmasindhu1888.vrishaVastu.sevenElevenTen;
  assert.equal(abhijitCheck.distance,22);
  assert.equal(abhijitCheck.status,"excluded-by-this-cycle");
});

test("Source-specific checks are diagnostic by default and require explicit source selection to veto",()=>{
  const row={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:5,nakshatra:4,abhijit:false,house:4}
  }};
  const diagnostic=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva"});
  assert.equal(diagnostic.profile.selectedSourceProfile,null);
  assert.ok(!diagnostic.failed.some(x=>x.startsWith("dharmasindhu-")));
  assert.equal(diagnostic.profile.sourceChecks.dharmasindhu1888.ghataChakra.status,"excluded-by-this-cycle");

  const selected=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"dharmasindhu1888",dharmasindhuVrishaVariant:"four-four-five"});
  assert.equal(selected.profile.selectedSourceProfile,"dharmasindhu1888");
  assert.ok(selected.failed.includes("dharmasindhu-vrisha-vastu-four-four-five"));
  assert.ok(selected.failed.includes("dharmasindhu-ghata-chakra"));
  assert.ok(selected.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));

  const variantMissing=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"dharmasindhu1888"});
  assert.ok(variantMissing.missing.includes("dharmasindhu-vrisha-variant-choice"));
});

test("Narada 56.718 Moon-house check is selected explicitly and stays conditional",()=>{
  const row={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:5,nakshatra:4,abhijit:false,house:12}
  }};
  const diagnostic=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva"});
  assert.equal(diagnostic.profile.sourceChecks.naradaPurana.moonHouse.status,"candidate-exclusion");
  assert.ok(!diagnostic.failed.includes("narada-moon-house-12"));
  const undecided=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"naradaPurana"});
  assert.ok(undecided.missing.includes("narada-56-718-reading-choice"));
  assert.ok(!undecided.failed.includes("narada-moon-house-12"));
  const selected=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"naradaPurana",narada5618Reading:"himanshuna"});
  assert.ok(selected.failed.includes("narada-moon-house-12"));
  assert.equal(selected.profile.narada5618Reading,"हिमांशुना");
  assert.ok(selected.pending.includes("narada-56-718-reading-finality"));
  assert.ok(selected.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));
  assert.throws(()=>grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"naradaPurana",narada5618Reading:"dvyamshuna"}));
  assert.throws(()=>grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"unknown"}));
});


test("Ghata/Kumbha chakra returns its eight traditional sectors, not a generic positive label",()=>{
  const at=(moonNakshatra)=>({...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:5,nakshatra:moonNakshatra,abhijit:false,house:2}
  }});
  const checks=n=>grihaPraveshaSourceChecks(at(n)).dharmasindhu1888.ghataChakra;
  assert.deepEqual([checks(1).sector,checks(1).outcome,checks(1).status],
    ["मुख","अग्निदाह","excluded-by-this-cycle"]);
  assert.deepEqual([checks(8).sector,checks(8).outcome,checks(8).status],
    ["दक्षिण","लाभ","not-excluded-by-this-cycle"]);
  assert.deepEqual([checks(12).sector,checks(12).outcome],
    ["पश्चिम","लक्ष्मीप्राप्ति"]);
  assert.deepEqual([checks(15).sector,checks(15).outcome,checks(15).status],
    ["उत्तर","कलह","excluded-by-this-cycle"]);
  assert.deepEqual([checks(19).sector,checks(19).outcome,checks(19).status],
    ["गर्भ","विनाश","excluded-by-this-cycle"]);
  assert.deepEqual([checks(23).sector,checks(23).outcome],
    ["गुदा","स्थिरता"]);
  assert.deepEqual([checks(26).sector,checks(26).outcome],
    ["कण्ठ","स्थिरता"]);
});


test("Published DVS-103 worked examples reproduce 27-star Kumbha and 28-star Vrisha counts",()=>{
  // DVS-103 Kumbha example: Sun Shatabhisha (24), Moon Rohini (4) => count 8, Dakshina/Labha.
  const kumbha={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:24,abhijit:false},
    moon:{rashi:2,nakshatra:4,abhijit:false,house:2}
  }};
  const kumbhaCheck=grihaPraveshaSourceChecks(kumbha).dharmasindhu1888.ghataChakra;
  assert.equal(kumbhaCheck.distance,8);
  assert.equal(kumbhaCheck.sector,"दक्षिण");
  assert.equal(kumbhaCheck.outcome,"लाभ");

  // DVS-103 Vrisha example: Sun Dhanishtha (23), Moon Hasta (13) => 28-star count 18.
  const vrisha={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:23,abhijit:false},
    moon:{rashi:5,nakshatra:13,abhijit:false,house:2}
  }};
  const vrishaCheck=grihaPraveshaSourceChecks(vrisha).dharmasindhu1888.vrishaVastu.sevenElevenTen;
  assert.equal(vrishaCheck.distance,18);
  assert.equal(vrishaCheck.status,"not-excluded-by-this-cycle");
});


test("Dharmasindhu and Narada source rules are not generalized to Supoorva or Dvandvabhaya",()=>{
  const row={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:5,nakshatra:4,abhijit:false,house:12}
  }};
  for(const activity of ["grihapraveshaSupoorva","grihapraveshaDvandvabhaya"]){
    const request=activity==="grihapraveshaSupoorva"
      ?{activity,journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha"}
      :{activity,restorationConfirmed:true,restorationCause:"fire"};
    for(const profile of ["dharmasindhu1888","naradaPurana"]){
      const selected=grihaPraveshaScreen(row,{...request,grihaEntrySourceProfile:profile,
        dharmasindhuVrishaVariant:"four-four-five"});
      assert.equal(selected.profile.sourceProfileNotAppliedReason!==undefined,true);
      assert.ok(selected.missing.includes(profile+"-scope-not-established-for-"+activity));
      assert.ok(!selected.failed.some(x=>x.startsWith("dharmasindhu-")||x.startsWith("narada-moon-house-")));
    }
  }
});


test("Dharmasindhu 7/11/10 house-start Vrisha cycle is never applied as a Griha Pravesha veto",()=>{
  const row={...baseRow(),grahas:{
    sun:{rashi:10,nakshatra:1,abhijit:false},
    moon:{rashi:5,nakshatra:4,abhijit:false,house:2}
  }};
  const entry=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",
    grihaEntrySourceProfile:"dharmasindhu1888",dharmasindhuVrishaVariant:"seven-eleven-ten"});
  assert.ok(entry.missing.includes("dharmasindhu-seven-eleven-ten-not-applicable-to-pravesha"));
  assert.ok(!entry.failed.includes("dharmasindhu-vrisha-vastu-seven-eleven-ten"));
  assert.ok(entry.failed.includes("dharmasindhu-ghata-chakra"));
  assert.equal(entry.profile.vrishaVastuVariantNotApplied,"griharambha-only");
});



test("Griha Pravesha door-direction tithi mapping is exhaustive and diagnostic-only",()=>{
  const expected={
    east:{group:"purna",tithis:[5,10,15]},
    south:{group:"nanda",tithis:[1,6,11]},
    west:{group:"bhadra",tithis:[2,7,12]},
    north:{group:"jaya",tithis:[3,8,13]}
  };
  for(const [direction,rule] of Object.entries(expected)){
    for(let phase=1;phase<=15;phase++){
      const result=grihaPraveshaDirectionChecks({doorDirection:direction,tithiPhase:phase,sunHouse:1});
      assert.equal(result.tithi.status,rule.tithis.includes(phase)?"matches":"does-not-match");
      assert.equal(result.tithi.group,rule.group);
      assert.equal(result.appliedAsVeto,false);
    }
  }
  assert.throws(()=>grihaPraveshaDirectionChecks({doorDirection:"northeast"}));
  assert.throws(()=>grihaPraveshaDirectionChecks({doorDirection:"east",tithiPhase:16}));
});

test("Griha Pravesha vama-Surya house ranges match all four directions",()=>{
  const expected={
    east:[8,9,10,11,12],
    south:[5,6,7,8,9],
    west:[2,3,4,5,6],
    north:[11,12,1,2,3]
  };
  for(const [direction,houses] of Object.entries(expected)){
    for(let house=1;house<=12;house++){
      const result=grihaPraveshaDirectionChecks({doorDirection:direction,tithiPhase:5,sunHouse:house});
      assert.equal(result.vamaSurya.status,houses.includes(house)?"matches":"does-not-match");
      assert.deepEqual(result.vamaSurya.allowed,houses);
    }
  }
});

test("directional checks are exposed as diagnostics without creating a match or veto",()=>{
  const row={...baseRow(),tithi:4,grahas:{...baseRow().grahas,sun:{...baseRow().grahas.sun,house:4}}};
  const result=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",doorDirection:"east"});
  assert.equal(result.profile.directionChecks.status,"diagnostic-only");
  assert.equal(result.profile.directionChecks.tithi.status,"matches");
  assert.equal(result.profile.directionChecks.vamaSurya.status,"does-not-match");
  assert.equal(result.profile.directionChecks.appliedAsVeto,false);
  assert.ok(result.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));
});


test("1945 Muhurtachintamani scan witness is indexed in code without implying independent source verification",()=>{
  const witness=grihaPraveshaScanWitness();
  assert.equal(witness.work,"Muhurtachintamani");
  assert.equal(witness.year,1945);
  assert.equal(witness.edition,5);
  assert.equal(witness.digitalWitness,"Jain Quantum item 002342");
  assert.deepEqual(witness.pages.map(x=>[x.printed,x.scan]),[
    [409,425],[437,453],[438,454],[439,455],[440,456],[441,457],[442,458],
    [443,459],[444,460],[445,461],[446,462],[447,463],[448,464]
  ]);
  assert.match(witness.evidenceLimit,/not thereby independently verified/);
  const result=grihaPraveshaScreen(baseRow(),{activity:"grihapraveshaApoorva"});
  assert.equal(result.profile.scanWitness,witness);
  assert.equal(result.profile.publicationApproved,false);
  assert.ok(result.pending.includes("mc-443-447-subtype-scope-matrix"));
  assert.ok(result.pending.includes("directional-door-nakshatra-scope"));
});


test("Moon-from-lagna positions 1, 6, 8 and 12 are separately exposed as diagnostic candidates",()=>{
  const excluded=[1,6,8,12];
  for(let house=1;house<=12;house++){
    const result=grihaPraveshaMoonFromLagnaCheck(house);
    assert.equal(result.status,excluded.includes(house)?"candidate-exclusion":"not-excluded-by-this-rule");
    assert.equal(result.houseFromLagna,house);
    assert.equal(result.appliedAsVeto,false);
    assert.equal(result.applicability,"entry-type-scope-to-confirm");
  }
  assert.equal(grihaPraveshaMoonFromLagnaCheck(null).status,"unavailable");
  assert.throws(()=>grihaPraveshaMoonFromLagnaCheck(0));
  assert.throws(()=>grihaPraveshaMoonFromLagnaCheck(13));
});

test("Moon-from-lagna candidate exclusions are visible but never become hard failures",()=>{
  const row={...baseRow(),grahas:{
    ...baseRow().grahas,
    moon:{...baseRow().grahas.moon,house:8}
  }};
  for(const activity of grihaPraveshaActivities){
    const request=activity==="grihapraveshaSupoorva"
      ?{activity,journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha"}
      :activity==="grihapraveshaDvandvabhaya"
        ?{activity,restorationConfirmed:true,restorationCause:"fire"}
        :{activity};
    const result=grihaPraveshaScreen(row,request);
    assert.equal(result.profile.houseChecks.moonFromLagna.status,"candidate-exclusion");
    assert.equal(result.profile.houseChecks.moonFromLagna.appliedAsVeto,false);
    assert.ok(!result.failed.includes("moon-house-8"));
    assert.ok(result.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));
  }
});


test("direction-specific entry nakshatras are exhaustive and remain separate diagnostics",()=>{
  const expected={
    east:[3,4],
    south:[11,13],
    west:[16,20],
    north:[25,26]
  };
  for(const [direction,allowed] of Object.entries(expected)){
    for(let nakshatraIndex=0;nakshatraIndex<27;nakshatraIndex++){
      const result=grihaPraveshaDoorNakshatraCheck(direction,nakshatraIndex);
      assert.equal(result.status,allowed.includes(nakshatraIndex)?"matches":"does-not-match");
      assert.deepEqual(result.allowed,allowed);
      assert.equal(result.applicability,"entry-type-scope-to-confirm");
      assert.equal(result.appliedAsVeto,false);
    }
  }
  assert.equal(grihaPraveshaDoorNakshatraCheck("east",null).status,"unavailable");
  assert.throws(()=>grihaPraveshaDoorNakshatraCheck("northeast",3));
  assert.throws(()=>grihaPraveshaDoorNakshatraCheck("east",27));
});

test("door-direction nakshatra diagnostic is exposed without becoming an exclusion",()=>{
  const row={...baseRow(),nakshatra:3};
  const result=grihaPraveshaScreen(row,{activity:"grihapraveshaApoorva",doorDirection:"east"});
  assert.equal(result.profile.doorNakshatraCheck.status,"matches");
  assert.equal(result.profile.doorNakshatraCheck.appliedAsVeto,false);
  assert.ok(!result.failed.includes("door-nakshatra"));
  assert.ok(result.missing.includes("griha-pravesha-rule-set-not-yet-public-approved"));
});


test("MC 13.6 Kalasha Chakra uses inclusive 27-star counting without Abhijit across all pairs",()=>{
  const sectors=["मुख",...Array(4).fill("पूर्व"),...Array(4).fill("दक्षिण"),
    ...Array(4).fill("पश्चिम"),...Array(4).fill("उत्तर"),...Array(4).fill("गर्भ"),
    ...Array(3).fill("गुदा"),...Array(3).fill("कण्ठ")];
  const results=["अग्निदाह",...Array(4).fill("उद्वसन"),...Array(4).fill("लाभ"),
    ...Array(4).fill("श्री"),...Array(4).fill("कलह"),...Array(4).fill("विनाश"),
    ...Array(3).fill("स्थैर्य"),...Array(3).fill("स्थिरत्व")];
  for(let sun=1;sun<=27;sun++){
    for(let n=1;n<=27;n++){
      const moon=(sun+n-2)%27+1;
      const row={...baseRow(),grahas:{sun:{nakshatra:sun},moon:{nakshatra:moon}}};
      const check=grihaPraveshaSourceChecks(row).muhurtaChintamani1945.kalashaChakra;
      assert.equal(check.distance,n);
      assert.equal(check.sector,sectors[n-1]);
      assert.equal(check.outcome,results[n-1]);
      assert.equal(check.status,n<=5||(n>=14&&n<=21)?"excluded-by-this-cycle":"not-excluded-by-this-cycle");
      assert.equal(check.appliedAsVeto,false);
      assert.equal(check.countEvidence,"verified-explicit-commentary");
      // The separate Abhijit flag does not change the ordinary 27-star index.
      row.grahas.sun.abhijit=true;row.grahas.moon.abhijit=true;
      assert.deepEqual(grihaPraveshaSourceChecks(row).muhurtaChintamani1945.kalashaChakra,check);
    }
  }
  for(const invalid of [null,0,28,1.5,"1"]){
    const row={grahas:{sun:{nakshatra:invalid},moon:{nakshatra:1}}};
    assert.equal(grihaPraveshaSourceChecks(row).muhurtaChintamani1945.kalashaChakra.status,"unavailable");
  }
  assert.equal(grihaPraveshaSourceChecks({}).muhurtaChintamani1945.kalashaChakra.status,"unavailable");
});


test("Returned Griha Pravesha source metadata cannot corrupt subsequent calculations",()=>{
  const row={...baseRow(),grahas:{
    sun:{nakshatra:1,abhijit:false},moon:{nakshatra:4,abhijit:false}
  }};
  const before=structuredClone(grihaPraveshaSourceChecks(row));
  const exposed=grihaPraveshaSourceChecks(row);
  exposed.dharmasindhu1888.vrishaVastu.fourFourFive.blockedRange[0]=5;
  exposed.dharmasindhu1888.vrishaVastu.fourFourFive.blockedRanges[1][0]=1;
  exposed.dharmasindhu1888.vrishaVastu.sevenElevenTen.blockedRange[0]=5;
  exposed.dharmasindhu1888.vrishaVastu.sevenElevenTen.blockedRanges[1][0]=1;
  exposed.dharmasindhu1888.ghataChakra.blockedRanges[0][0]=5;
  exposed.dharmasindhu1888.ghataChakra.blockedRange[1]=1;
  exposed.muhurtaChintamani1945.kalashaChakra.blockedRange[0]=6;
  assert.deepEqual(grihaPraveshaSourceChecks(row),before);
  assert.equal(grihaPraveshaSourceChecks(row).dharmasindhu1888.vrishaVastu.fourFourFive.status,"excluded-by-this-cycle");
  assert.equal(grihaPraveshaSourceChecks(row).dharmasindhu1888.ghataChakra.status,"excluded-by-this-cycle");
  assert.deepEqual(grihaPraveshaSourceChecks(row).muhurtaChintamani1945.kalashaChakra.blockedRange,[1,5]);
});

test("Returned direction and nakshatra metadata cannot modify subsequent matches",()=>{
  for(const [door,tithi,sunHouse,nakshatra] of [
    ["east",5,8,3],["south",1,5,11],["west",2,2,16],["north",3,11,25]
  ]){
    const request={doorDirection:door,tithiPhase:tithi,sunHouse};
    const before=structuredClone(grihaPraveshaDirectionChecks(request));
    const exposed=grihaPraveshaDirectionChecks(request);
    exposed.tithi.allowed[0]=99;
    exposed.vamaSurya.allowed[0]=99;
    assert.deepEqual(grihaPraveshaDirectionChecks(request),before);
    assert.equal(grihaPraveshaDirectionChecks(request).tithi.status,"matches");
    assert.equal(grihaPraveshaDirectionChecks(request).vamaSurya.status,"matches");
    const n=grihaPraveshaDoorNakshatraCheck(door,nakshatra);
    n.allowed[0]=99;
    const unavailable=grihaPraveshaDoorNakshatraCheck(door,null);
    unavailable.allowed[0]=99;
    assert.equal(grihaPraveshaDoorNakshatraCheck(door,nakshatra).status,"matches");
  }
});

test("Vidyarambha maps actual local tithi and nakshatra partitions to independent witnesses",()=>{
  const engine=createMuhurtaEngine(options);
  const day=engine.day("2026-12-23",{activity:"vidyarambha"});
  assert.deepEqual(day.tithis.map(t=>t.index),[13,14,15]);
  assert.deepEqual(day.tithis.map(t=>t.vidyarambhaEvidence.masa.month),
    ["margashirsha","margashirsha","pausha"]);
  for(const t of day.tithis){
    assert.equal(t.vidyarambhaEvidence.witnesses.length,7);
    assert.equal(t.vidyarambhaEvidence.witnesses[0].sourceProfile,"gautama-nitya");
    assert.equal(t.vidyarambhaEvidence.witnesses[0].matches,true);
    assert.equal(engine.at(t.start,{detail:false}).limbs.tithi-1,t.index);
    assert.equal(engine.at(t.end-1,{detail:false}).limbs.tithi-1,t.index);
  }
  for(const row of day.rows){
    const evidence=row.vidyarambhaEvidence;
    assert.equal(evidence.status,"incomplete");
    assert.equal(evidence.nakshatras.length,5);
    assert.equal(evidence.nakshatras.every(x=>x.nakshatra===row.nakshatra),true);
    assert.equal(evidence.naturePolicy,null);
    assert.equal(evidence.grahaSelection,null);
    assert.equal(evidence.houseModel,"whole-sign");
    assert.equal(evidence.houses.length,9);
    const atEnd=engine.at(row.end-1,{detail:false});
    for(const h of evidence.houses){
      assert.equal(h.house,row.grahas[h.graha].house);
      assert.equal(h.house,atEnd.grahas[h.graha].house);
      assert.equal(h.withoutNature,h.house===8?"inauspicious":h.house===11?"praised":null);
    }
    assert.notEqual(row.decision.status,"matched");
  }
  assert.deepEqual(day.windows,[]);
  assert.equal(isPublicMuhurtaActivity("vidyarambha"),false);
  const pausha=engine.day("2027-01-18",{activity:"vidyarambha",month:"magha"});
  const ekadashi=pausha.tithis.find(t=>t.index===10).vidyarambhaEvidence;
  assert.equal(ekadashi.masa.month,"pausha");
  assert.deepEqual(ekadashi.witnesses.filter(w=>w.matches).map(w=>w.sourceProfile),
    ["mc-manvadi","mc554-listed-tithis"]);
  const magha=engine.day("2027-02-17",{activity:"vidyarambha"});
  assert.deepEqual(magha.tithis.find(t=>t.index===11).vidyarambhaEvidence.witnesses
    .filter(w=>w.matches).map(w=>w.sourceProfile),
    ["mc554-listed-tithis","piyushadhara-smriti-sopapada","nirnaya-sindhu-smrityarthasara-sopapada"]);
  const adhika=engine.day("2026-05-25",{activity:"vidyarambha"});
  for(const t of adhika.tithis){
    assert.equal(t.vidyarambhaEvidence.masa.kind,"adhika");
    assert.ok(t.vidyarambhaEvidence.witnesses.slice(1).every(w=>w.matches===null));
  }
  const buy=engine.day("2027-01-03",{activity:"buy"});
  assert.ok(buy.rows.every(r=>!Object.hasOwn(r,"vidyarambhaEvidence")));
  assert.ok(buy.tithis.every(t=>!Object.hasOwn(t,"vidyarambhaEvidence")));
});

test("Vidyarambha real night transitions preserve both Nishitha conventions",()=>{
  const engine=createMuhurtaEngine(options);
  for(const [date,expected] of [["2027-01-04",true],["2027-01-19",false]]){
    const day=engine.day(date,{activity:"vidyarambha"});
    assert.deepEqual(day.vidyarambhaPradoshaEvidence.map(x=>x.mode),["fixed_2_ghati","ratrimana_15th"]);
    for(const profile of day.vidyarambhaPradoshaEvidence){
      assert.equal(profile.transitions.length,1);
      const t=profile.transitions[0];
      assert.equal(t.fromTithi%15,11);
      assert.equal(t.toTithi,t.fromTithi+1);
      assert.ok(t.transitionMs>day.sunset&&t.transitionMs<day.nextSunrise);
      assert.equal(engine.at(t.transitionMs-1,{detail:false}).limbs.tithi-1,t.fromTithi);
      assert.equal(engine.at(t.transitionMs,{detail:false}).limbs.tithi-1,t.toTithi);
      assert.equal(t.witness.matches,expected);
    }
    assert.notEqual(day.vidyarambhaPradoshaEvidence[0].nishitha.nishithaStartMs,
      day.vidyarambhaPradoshaEvidence[1].nishitha.nishithaStartMs);
    assert.deepEqual(day.windows,[]);
  }
  const coastal=createMuhurtaEngine({...options,observer:{latitude:19.076,longitude:72.8777,elevation:14}});
  const day=coastal.day("2027-01-04",{activity:"vidyarambha"});
  assert.ok(day.vidyarambhaPradoshaEvidence.every(p=>p.nishitha.nishithaStartMs>day.sunset));
  assert.ok(day.rows.every(r=>r.decision.status!=="matched"));
  const noNightTransition=engine.day("2027-01-03",{activity:"vidyarambha"});
  assert.ok(noNightTransition.vidyarambhaPradoshaEvidence.every(p=>p.transitions.length===0));
});

test("Vidyarambha actual Makara and Mesha ingresses include adjacent-day Paksini evidence",()=>{
  const e=createMuhurtaEngine(options);
  for(const [before,current,after,sign,segments] of [
    ["2027-01-13","2027-01-14","2027-01-15",9,["day","night","following-day"]],
    ["2027-04-13","2027-04-14","2027-04-15",0,["previous-night","day","following-night"]]
  ]){
    const days=[before,current,after].map(date=>e.day(date,{activity:"vidyarambha"}));
    const witnesses=days.map(d=>d.vidyarambhaSankrantiEvidence.events.find(x=>x.sign===sign));
    const event=witnesses[1];
    assert.ok(witnesses.every(x=>x.ingressMs===event.ingressMs));
    assert.equal(event.localDate,current);
    assert.deepEqual(event.paksini.interval.segments,segments);
    assert.equal(e.at(event.ingressMs-1).grahas.sun.rashi,(sign+11)%12+1);
    assert.equal(e.at(event.ingressMs).grahas.sun.rashi,sign+1);
    assert.deepEqual(event.paksiniSelectedDayOverlap,{startMs:days[1].sunrise,endMs:days[1].nextSunrise});
    if(sign===9){
      assert.equal(witnesses[0].paksiniSelectedDayOverlap,null);
      assert.deepEqual(witnesses[2].paksiniSelectedDayOverlap,{startMs:days[2].sunrise,endMs:days[2].sunset});
    }else{
      assert.deepEqual(witnesses[0].paksiniSelectedDayOverlap,{startMs:days[0].sunset,endMs:days[0].nextSunrise});
      assert.equal(witnesses[2].paksiniSelectedDayOverlap,null);
    }
    for(const d of days){
      assert.equal(d.vidyarambhaSankrantiEvidence.status,"incomplete");
      assert.equal(d.windows.length,0);
    }
  }
});

test("Vidyarambha ordinary night ingress uses local next-day label, not UTC date or civil midnight",()=>{
  const e=createMuhurtaEngine(options);
  const d=e.day("2027-11-16",{activity:"vidyarambha"});
  const next=e.day("2027-11-17",{activity:"vidyarambha"});
  const [event]=d.vidyarambhaSankrantiEvidence.events;
  assert.equal(event.sign,7);
  assert.ok(event.ingressMs>d.sunset+(d.nextSunrise-d.sunset)/2);
  assert.deepEqual(event.punyaDayLabels,["2027-11-17"]);
  assert.equal(event.ordinarySelectedDay,false);
  assert.equal(next.vidyarambhaSankrantiEvidence.events[0].ordinarySelectedDay,true);
  assert.equal(event.paksini.interval,null);
  const daytime=e.day("2027-02-13",{activity:"vidyarambha"}).vidyarambhaSankrantiEvidence.events[0];
  assert.equal(daytime.sign,10);
  assert.equal(daytime.punyaDayLabels,null);
  assert.equal(daytime.ordinarySelectedDay,null);
  assert.equal(e.day("2027-01-24",{activity:"vidyarambha"}).vidyarambhaSankrantiEvidence.events.length,0);
  assert.equal(Object.hasOwn(e.day("2027-11-16",{activity:"buy"}),"vidyarambhaSankrantiEvidence"),false);
  assert.equal(isPublicMuhurtaActivity("vidyarambha"),false);
});

test("Vidyarambha detects exact sunrise ingress once without deciding the boundary policy",()=>{
  const date="2027-04-14",day=86400000,hour=3600000;
  const solar=d=>{
    const midnight=Date.parse(d+"T00:00:00Z");
    return {sunrise:midnight+6*hour,sunset:midnight+18*hour,nextSunrise:midnight+day+6*hour};
  };
  const t=solar(date).sunrise;
  const angleAt=ms=>(360+(ms-t)/day)%360;
  const result=vidyarambhaSankrantiEvidence({date,solar,angleAt});
  assert.equal(result.events.length,1);
  const [event]=result.events;
  assert.equal(event.ingressMs,t);
  assert.equal(event.sign,0);
  assert.equal(event.paksini.interval,null);
  assert.ok(event.paksini.pending.includes("exact-day-night-boundary-policy"));
  assert.equal(event.paksiniSelectedDayOverlap,null);
});

test("Vidyarambha two-day Trimuhurta evidence evaluates actual tithi across sunrise",()=>{
  const e=createMuhurtaEngine(options);
  const d=e.day("2026-12-23",{activity:"vidyarambha"});
  const [previous,next]=d.vidyarambhaTrimuhurtaEvidence.pairs;
  assert.deepEqual([previous.firstDate,previous.secondDate,next.firstDate,next.secondDate],
    ["2026-12-22","2026-12-23","2026-12-23","2026-12-24"]);
  for(const p of previous.profiles){
    assert.equal(p.overlap,true);
    assert.equal(p.tithi,13);
    assert.equal(p.witnesses.find(w=>w.sourceProfile==="gautama-nitya").matches,true);
    for(const t of [p.thresholds.firstTrimuhurtaStartMs,p.thresholds.secondTrimuhurtaEndMs-1]){
      assert.equal(e.at(t,{detail:false}).limbs.tithi-1,p.tithi);
    }
  }
  assert.ok(next.profiles.every(p=>p.overlap===false));
  assert.notEqual(previous.profiles[0].thresholds.firstTrimuhurtaStartMs,previous.profiles[1].thresholds.firstTrimuhurtaStartMs);
  const nonProhibited=e.day("2027-01-12",{activity:"vidyarambha"}).vidyarambhaTrimuhurtaEvidence.pairs;
  assert.ok(nonProhibited.every(pair=>pair.profiles.every(p=>p.overlap===true&&p.witnesses.every(w=>w.matches===false))));
  assert.equal(d.vidyarambhaTrimuhurtaEvidence.status,"incomplete");
  assert.deepEqual(d.windows,[]);
  assert.equal(Object.hasOwn(e.day("2026-12-23",{activity:"buy"}),"vidyarambhaTrimuhurtaEvidence"),false);
});

test("Vidyarambha Trimuhurta comparison does not silently select a duration convention",()=>{
  const date="2027-01-01",hour=3600000,day=24*hour;
  const solar=d=>{
    const midnight=Date.parse(d+"T00:00:00Z");
    return {sunrise:midnight+7*hour,sunset:midnight+17*hour,nextSunrise:midnight+day+7*hour};
  };
  const transition=solar(date).sunset-2.2*hour;
  const result=vidyarambhaTrimuhurtaEvidence({date,solar,
    angleAt:t=>168+(t-transition)*0.3/hour,
    monthAt:()=>({month:"pausha",kind:"ordinary"})});
  const [fixed,seasonal]=result.pairs[1].profiles;
  assert.equal(fixed.overlap,false);
  assert.equal(seasonal.overlap,true);
  assert.equal(seasonal.tithi,14);
  assert.equal(seasonal.witnesses[0].matches,true);
  assert.equal(result.status,"incomplete");
});
