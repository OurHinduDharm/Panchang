// Source-aware, research-only Griha Pravesha profiles.
// Source-specific checks are opt-in and never certify a complete muhurta.
// The public activity allowlist and the fail-closed approval gate are separate.
const VALID_MONTHS = new Set([
  "chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada",
  "ashvina","kartika","margashirsha","pausha","magha","phalguna"
]);
const APOORVA_PREFERRED_MONTHS = new Set(["magha","phalguna","vaishakha","jyeshtha"]);
const APOORVA_MEDIUM_MONTHS = new Set(["kartika","margashirsha"]);
const APOORVA_GENERAL_PROHIBITIONS = new Set(["chaitra","ashadha"]);
const RIKTA = new Set([4,9,14]);
const PHASE_REQUIRED = ["guruPhase","shukraPhase"];
const SOURCE_PROFILES = Object.freeze(["dharmasindhu1888","naradaPurana"]);
const VRISHA_VARIANTS = Object.freeze(["four-four-five","seven-eleven-ten"]);
const VRISHA_27_BLOCKS = Object.freeze([[4,7],[15,18],[23,27]]);
const VRISHA_28_BLOCKS = Object.freeze([[1,7],[19,28]]);
const GHATA_BLOCKS = Object.freeze([[1,5],[14,21]]);
const GHATA_SEGMENTS = Object.freeze([
  {start:1,end:1,sector:"मुख",outcome:"अग्निदाह",excluded:true},
  {start:2,end:5,sector:"पूर्व",outcome:"उद्वास/चिन्ता",excluded:true},
  {start:6,end:9,sector:"दक्षिण",outcome:"लाभ",excluded:false},
  {start:10,end:13,sector:"पश्चिम",outcome:"लक्ष्मीप्राप्ति",excluded:false},
  {start:14,end:17,sector:"उत्तर",outcome:"कलह",excluded:true},
  {start:18,end:21,sector:"गर्भ",outcome:"विनाश",excluded:true},
  {start:22,end:24,sector:"गुदा",outcome:"स्थिरता",excluded:false},
  {start:25,end:27,sector:"कण्ठ",outcome:"स्थिरता",excluded:false}
]);
const NARADA_MOON_HOUSES = Object.freeze([1,12,8,6]);

export const grihaPraveshaActivities = Object.freeze([
  "grihapraveshaApoorva",
  "grihapraveshaSupoorva",
  "grihapraveshaDvandvabhaya"
]);

const commonPending = Object.freeze([
  "complete-panchanga-shuddhi-scope",
  "auspicious-lagna-definition",
  "malefic-occupied-or-vedha-nakshatra-algorithm",
  "vasistha-complex-placement-verses",
  "fourth-eighth-house-emptiness-interpretation",
  "benefic-malefic-house-placement-verses",
  "janma-relative-upachaya-rules",
  "moon-from-lagna-entry-type-scope",
  "door-direction-tithi-and-vama-surya-profile-scope",
  "directional-door-nakshatra-scope",
  "vastu-puja-nakshatra-scope",
  "mc-443-447-subtype-scope-matrix",
  "supoorva-general-traveller-scope",
  "dvandvabhaya-exception-months-exact-scope",
  "dharmasindhu-cycle-tradition-and-counting-validation",
  "ghata-chakra-commentarial-interpretation",
  "manasara-ubhayoh-sthirarashau-meaning",
  "narada-56-718-reading-finality"
]);

// Scan witness index for the inspected 1945 fifth edition.
// These are printed-page / digital-scan coordinates, not independent
// verification of the authorities quoted inside Muhurtachintamani.
const MC_SCAN_WITNESS = Object.freeze({
  work: "Muhurtachintamani",
  author: "Ram Daivajna",
  editor: "Narayanram Acharya",
  press: "Nirnayasagar Press, Bombay",
  year: 1945,
  edition: 5,
  commentary: "Piyushadhara by Govinda Jyotirvid",
  digitalWitness: "Jain Quantum item 002342",
  pages: Object.freeze([
    Object.freeze({printed:409,scan:425,scope:"entry taxonomy; Supoorva journey-return context"}),
    Object.freeze({printed:437,scan:453,scope:"Apoorva new-house entry"}),
    Object.freeze({printed:438,scan:454,scope:"Apoorva ayana, month, paksha and planetary phase"}),
    Object.freeze({printed:439,scan:455,scope:"Apoorva solar/lunar month and nakshatra material"}),
    Object.freeze({printed:440,scan:456,scope:"Dvandvabhaya calamity-restoration entry"}),
    Object.freeze({printed:441,scan:457,scope:"Vasistha/Narada kala-shuddhi and exception scope"}),
    Object.freeze({printed:442,scan:458,scope:"Vastu puja and bhuta-bali"}),
    Object.freeze({printed:443,scan:459,scope:"candidate common rules: houses, Moon, lagna and weekday"}),
    Object.freeze({printed:444,scan:460,scope:"Vama Surya and Guru/Shukra directional material"}),
    Object.freeze({printed:445,scan:461,scope:"directional tithi and entry chakra"}),
    Object.freeze({printed:446,scan:462,scope:"Kalasha Vastu chakra; distinct from Vama Surya"}),
    Object.freeze({printed:447,scan:463,scope:"door-direction nakshatra and Abdatraya result"}),
    Object.freeze({printed:448,scan:464,scope:"chapter colophon"})
  ]),
  evidenceLimit:"Quoted Vasistha, Narada, Sripati and other authorities are not thereby independently verified from their own editions."
});

export function grihaPraveshaScanWitness(){
  return MC_SCAN_WITNESS;
}


// MC 13.3 / Piyushadhara 1945 printed p.443.
// The Moon's position is counted from the lagna. Diagnostic only until the
// verse/commentary applicability is mapped separately to all three entry types.
const MOON_FROM_LAGNA_CANDIDATE_EXCLUSIONS = Object.freeze([1,6,8,12]);
export function grihaPraveshaMoonFromLagnaCheck(moonHouseFromLagna){
  if(moonHouseFromLagna!=null&&(!Number.isInteger(moonHouseFromLagna)||
    moonHouseFromLagna<1||moonHouseFromLagna>12))
    throw new RangeError("moonHouseFromLagna must be 1..12");
  const unavailable=moonHouseFromLagna==null;
  return {
    status:unavailable?"unavailable":
      MOON_FROM_LAGNA_CANDIDATE_EXCLUSIONS.includes(moonHouseFromLagna)
        ?"candidate-exclusion":"not-excluded-by-this-rule",
    houseFromLagna:moonHouseFromLagna??null,
    candidateExcludedHouses:MOON_FROM_LAGNA_CANDIDATE_EXCLUSIONS,
    applicability:"entry-type-scope-to-confirm",
    source:"MC 13.3; Piyushadhara 1945 printed p.443 (scan 459)",
    appliedAsVeto:false
  };
}

// MC 13.5 / Piyushadhara 1945 printed pp.444–445.
// Diagnostic only: direction-specific tithi and the "Sun on the left" cycle
// are separate checks and do not by themselves approve a complete entry muhurta.
const DOOR_TITHI = Object.freeze({
  east:{name:"पूर्वमुखी",group:"purna",tithis:[5,10,15]},
  south:{name:"दक्षिणमुखी",group:"nanda",tithis:[1,6,11]},
  west:{name:"पश्चिममुखी",group:"bhadra",tithis:[2,7,12]},
  north:{name:"उत्तरमुखी",group:"jaya",tithis:[3,8,13]}
});
const VAMA_SUN_HOUSES = Object.freeze({
  east:[8,9,10,11,12],
  south:[5,6,7,8,9],
  west:[2,3,4,5,6],
  north:[11,12,1,2,3]
});
// Zero-based nakshatra indices in the engine's 27-nakshatra order.
const DOOR_NAKSHATRA = Object.freeze({
  east:[3,4],       // Rohini, Mrigashira
  south:[11,13],    // Uttara Phalguni, Chitra
  west:[16,20],     // Anuradha, Uttara Ashadha
  north:[25,26]     // Uttara Bhadrapada, Revati
});
export function grihaPraveshaDoorNakshatraCheck(doorDirection,nakshatraIndex){
  if(doorDirection!=null&&!Object.hasOwn(DOOR_NAKSHATRA,doorDirection))
    throw new RangeError("doorDirection must be east, south, west or north");
  if(nakshatraIndex!=null&&(!Number.isInteger(nakshatraIndex)||nakshatraIndex<0||nakshatraIndex>26))
    throw new RangeError("nakshatraIndex must be 0..26");
  if(doorDirection==null||nakshatraIndex==null)
    return {status:"unavailable",doorDirection:doorDirection??null,
      nakshatraIndex:nakshatraIndex??null,allowed:doorDirection==null?null:[...DOOR_NAKSHATRA[doorDirection]],
      applicability:"entry-type-scope-to-confirm",appliedAsVeto:false,
      source:"MC 13.5; Piyushadhara 1945 printed p.447 (scan 463)"};
  const allowed=DOOR_NAKSHATRA[doorDirection];
  return {
    status:allowed.includes(nakshatraIndex)?"matches":"does-not-match",
    doorDirection,nakshatraIndex,allowed:[...allowed],
    applicability:"entry-type-scope-to-confirm",
    appliedAsVeto:false,
    source:"MC 13.5; Piyushadhara 1945 printed p.447 (scan 463)"
  };
}
export function grihaPraveshaDirectionChecks({doorDirection,tithiPhase,sunHouse}={}){
  if(doorDirection!=null&&!Object.hasOwn(DOOR_TITHI,doorDirection))
    throw new RangeError("doorDirection must be east, south, west or north");
  if(tithiPhase!=null&&(!Number.isInteger(tithiPhase)||tithiPhase<1||tithiPhase>15))
    throw new RangeError("tithiPhase must be 1..15");
  if(sunHouse!=null&&(!Number.isInteger(sunHouse)||sunHouse<1||sunHouse>12))
    throw new RangeError("sunHouse must be 1..12");
  if(doorDirection==null)return {status:"unavailable",source:"MC 13.5; Piyushadhara 1945 pp.444–445"};
  const tithiRule=DOOR_TITHI[doorDirection],sunAllowed=VAMA_SUN_HOUSES[doorDirection];
  return {
    status:"diagnostic-only",
    doorDirection,
    directionName:tithiRule.name,
    tithi:{status:tithiPhase==null?"unavailable":tithiRule.tithis.includes(tithiPhase)?"matches":"does-not-match",
      group:tithiRule.group,allowed:[...tithiRule.tithis],actual:tithiPhase??null},
    vamaSurya:{status:sunHouse==null?"unavailable":sunAllowed.includes(sunHouse)?"matches":"does-not-match",
      allowed:[...sunAllowed],actual:sunHouse??null},
    source:"MC 13.5; Piyushadhara 1945 pp.444–445",
    appliedAsVeto:false
  };
}

function validateActivity(activity){
  if(!grihaPraveshaActivities.includes(activity))throw new RangeError("Unknown Griha Pravesha type");
}
function requirePhases(row,failed,missing){
  for(const key of PHASE_REQUIRED){
    if(row[key]==="unknown"||row[key]==null)missing.push(key);
    else if(row[key]!=="clear")failed.push(key+"-"+row[key]);
  }
}
function validateRow(row){
  if(!row||!Number.isInteger(row.tithi)||row.tithi<0||row.tithi>29)
    throw new RangeError("Griha Pravesha requires tithi index 0..29");
  if(!row.lagna||!Number.isInteger(row.lagna.rashi)||row.lagna.rashi<1||row.lagna.rashi>12)
    throw new RangeError("Griha Pravesha requires a valid lagna");
  if(!Number.isInteger(row.nakshatra)||row.nakshatra<0||row.nakshatra>26)
    throw new RangeError("Griha Pravesha requires nakshatra index 0..26");
}

// Distances are inclusive: the Sun's own star is number 1.
export function cyclicNakshatraDistance(from,to,count=27){
  if(!Number.isInteger(count)||count<1||!Number.isInteger(from)||!Number.isInteger(to)||
     from<1||from>count||to<1||to>count)return null;
  return ((to-from+count)%count)+1;
}
function blockedRange(distance,ranges){
  const match=ranges.find(([start,end])=>distance>=start&&distance<=end);
  // Never expose the nested internal rule arrays through returned diagnostics.
  return match?[...match]:null;
}
function cycleResult(distance,ranges){
  if(distance===null)return {status:"unavailable",distance:null,blockedRange:null};
  const range=blockedRange(distance,ranges);
  return {status:range?"excluded-by-this-cycle":"not-excluded-by-this-cycle",
    distance,blockedRange:range};
}
function ghataResult(distance){
  if(distance===null)return {status:"unavailable",distance:null,sector:null,outcome:null,blockedRange:null};
  const segment=GHATA_SEGMENTS.find(x=>distance>=x.start&&distance<=x.end);
  const range=blockedRange(distance,GHATA_BLOCKS);
  return {status:segment.excluded?"excluded-by-this-cycle":"not-excluded-by-this-cycle",
    distance,sector:segment.sector,outcome:segment.outcome,blockedRange:range};
}
// MC 13.6, Piyushadhara (1945), printed p.446 / scan 462:
// "एवमभिजिद्रहितानि सप्तविंशतिभानि स्युः" explicitly excludes Abhijit.
// The eight sector boundaries agree with the Dharmasindhu Ghata interpretation,
// but this is an independent textual witness, not a merged source policy.
function mcKalashaResult(distance){
  const result=ghataResult(distance);
  const outcomes={
    "मुख":"अग्निदाह","पूर्व":"उद्वसन","दक्षिण":"लाभ","पश्चिम":"श्री",
    "उत्तर":"कलह","गर्भ":"विनाश","गुदा":"स्थैर्य","कण्ठ":"स्थिरत्व"
  };
  return {
    ...result,
    outcome:outcomes[result.sector]??null,
    source:"Muhurtachintamani 13.6; Piyushadhara, 1945, printed p.446 / leaf 462",
    scanUrl:"https://jainqq.org/explore/002342/462",
    countConvention:"27-star inclusive count from Sun (first), without Abhijit",
    countEvidence:"verified-explicit-commentary",
    applicability:"griha-pravesha; subtype scope unresolved",
    appliedAsVeto:false
  };
}
function nakshatra28Index(graha){
  if(!graha||!Number.isInteger(graha.nakshatra)||graha.nakshatra<1||graha.nakshatra>27||
     typeof graha.abhijit!=="boolean")return null;
  // Abhijit is inserted after Uttara Ashadha in the 28-star convention.
  if(graha.abhijit)return 22;
  return graha.nakshatra>=22?graha.nakshatra+1:graha.nakshatra;
}

export function grihaPraveshaSourceChecks(row){
  const sun=row.grahas?.sun,moon=row.grahas?.moon;
  const distance27=cyclicNakshatraDistance(sun?.nakshatra,moon?.nakshatra,27);
  const sun28=nakshatra28Index(sun),moon28=nakshatra28Index(moon);
  const distance28=cyclicNakshatraDistance(sun28,moon28,28);
  const moonHouse=moon?.house;
  return {
    dharmasindhu1888:{
      source:"Dharmasindhu 1888, §§135.6–7 and 136.4",
      countFrom:"Sun's nakshatra to the entry (Moon's) nakshatra, inclusive",
      vrishaVastu:{
        fourFourFive:{
          ...cycleResult(distance27,VRISHA_27_BLOCKS),
          blockedRanges:VRISHA_27_BLOCKS.map(range=>[...range]),
          applicability:"griharambha-and-pravesha",
          useForPravesha:true,
          interpretationSource:"Dharmasindhu §135.7 dual reference; Muhurtamartanda 6.6 commentary"
        },
        sevenElevenTen:{
          ...cycleResult(distance28,VRISHA_28_BLOCKS),
          blockedRanges:VRISHA_28_BLOCKS.map(range=>[...range]),
          convention:"28-star cycle with Abhijit inserted after Uttara Ashadha",
          applicability:"griharambha-only; do not apply to Griha Pravesha",
          useForPravesha:false,
          interpretationSource:"Dharmasindhu §135.6; Muhurtamartanda commentary contrasts MC house-start Vrisha with MC entry Kumbha"
        }
      },
      ghataChakra:{
        ...ghataResult(distance27),
        blockedRanges:GHATA_BLOCKS.map(range=>[...range]),
        countConvention:"27-star Kumbha sequence, without separate Abhijit insertion",
        applicability:"griha-pravesha",
        useForPravesha:true,
        interpretationSource:"Dharmasindhu §136.4; Martandapriya Hindi commentary; corroborating DVS-103 (UOU 2021), Kumbha Chakra Unit 1.5",
        countEvidence:"Dharmasindhu §136.4 gives exclusions; MC 13.6 Piyushadhara p.446 explicitly confirms the parallel 27-star convention, not an independent explicit Dharmasindhu count"
      }
    },
    muhurtaChintamani1945:{
      kalashaChakra:mcKalashaResult(distance27)
    },
    naradaPurana:{
      source:"Narada Purana, Purvabhaga 1.56.718",
      reportedReading:"हिमांशुना",
      transcriptionVariant:"द्वियांशुना",
      moonHouse:Number.isInteger(moonHouse)&&moonHouse>=1&&moonHouse<=12?{
        house:moonHouse,
        status:NARADA_MOON_HOUSES.includes(moonHouse)?"candidate-exclusion":"not-excluded-by-this-reading",
        excludedHouses:NARADA_MOON_HOUSES
      }:{house:null,status:"unavailable",excludedHouses:NARADA_MOON_HOUSES},
      interpretationStatus:"conditional-on-himanshuna-reading",
      evidenceNote:"Scan-reading supplied in the research report; online transcriptions disagree."
    }
  };
}

function applySelectedSourceProfile(row,request,profile,failed,missing,pending){
  const selected=request.grihaEntrySourceProfile;
  if(selected==null)return;
  if(!SOURCE_PROFILES.includes(selected))
    throw new RangeError("grihaEntrySourceProfile must be dharmasindhu1888 or naradaPurana");

  const checks=profile.sourceChecks;
  profile.selectedSourceProfile=selected;
  // The newly collated Dharmasindhu and Narada passages have not been
  // mapped to MC's Supoorva/Dvandvabhaya categories. Apply only to Apoorva.
  if(profile.type!=="grihapraveshaApoorva"){
    profile.sourceProfileNotAppliedReason="The cited passages are not proven to cover Supoorva or Dvandvabhaya.";
    missing.push(selected+"-scope-not-established-for-"+profile.type);
    pending.push(selected+"-scope-mapping-to-mc-entry-types");
    return;
  }
  if(selected==="dharmasindhu1888"){
    const variant=request.dharmasindhuVrishaVariant;
    if(variant==null)missing.push("dharmasindhu-vrisha-variant-choice");
    else if(!VRISHA_VARIANTS.includes(variant))
      throw new RangeError("dharmasindhuVrishaVariant must be four-four-five or seven-eleven-ten");
    else{
      const result=checks.dharmasindhu1888.vrishaVastu[
        variant==="four-four-five"?"fourFourFive":"sevenElevenTen"];
      profile.selectedVrishaVastuVariant=variant;
      if(variant==="seven-eleven-ten"){
        // §135.6/DVS-103 describe the 28-star Vrisha pattern for house-start.
        // MC's own entry passage uses Kumbha; §135.7's 4/4/5 alternative is
        // the one that explicitly names both house-start and entry.
        profile.vrishaVastuVariantNotApplied="griharambha-only";
        missing.push("dharmasindhu-seven-eleven-ten-not-applicable-to-pravesha");
        pending.push("dharmasindhu-vrisha-28-star-cycle-house-start-only");
      }else if(result.status==="unavailable"){
        missing.push("dharmasindhu-vrisha-nakshatra-index");
      }else if(result.status==="excluded-by-this-cycle"){
        failed.push("dharmasindhu-vrisha-vastu-four-four-five");
      }
    }
    const ghata=checks.dharmasindhu1888.ghataChakra;
    if(ghata.status==="unavailable")missing.push("dharmasindhu-ghata-nakshatra-index");
    else if(ghata.status==="excluded-by-this-cycle")failed.push("dharmasindhu-ghata-chakra");
    pending.push("dharmasindhu-counting-and-commentary-scope-review");
  }else{
    const reading=request.narada5618Reading;
    if(reading==null){
      missing.push("narada-56-718-reading-choice");
    }else if(reading!=="himanshuna"){
      throw new RangeError('narada5618Reading must be "himanshuna" to activate the Moon-house reading');
    }else{
      profile.narada5618Reading="हिमांशुना";
      const moon=checks.naradaPurana.moonHouse;
      if(moon.status==="unavailable")missing.push("narada-moon-house");
      else if(moon.status==="candidate-exclusion")failed.push("narada-moon-house-"+moon.house);
    }
    pending.push("narada-56-718-reading-finality",
      "narada-56-718-benefic-malefic-placement-interpretation");
  }
}

export function grihaPraveshaScreen(row,request={}){
  const activity=request.activity;
  validateActivity(activity);
  validateRow(row);
  const failed=[],missing=[],pending=[...commonPending];
  const phase=row.tithi%15+1;
  // Vasistha's explicitly tri-vidha prohibition: rikta tithi and Amavasya.
  if(RIKTA.has(phase))failed.push("rikta-tithi");
  if(row.tithi===29)failed.push("amavasya");
  const profile={
    type:activity,
    panchangaShuddhiRequired:true,
    suitableLagnaRequired:true,
    vastuPujaRequired:true,
    avoidMaleficOccupiedOrVedhaNakshatra:true,
    publicationApproved:false,
    scanWitness:MC_SCAN_WITNESS,
    sourceChecks:grihaPraveshaSourceChecks(row),
    houseChecks:{
      moonFromLagna:grihaPraveshaMoonFromLagnaCheck(row.grahas?.moon?.house)
    },
    selectedSourceProfile:null,
    directionChecks:request.doorDirection==null?null:grihaPraveshaDirectionChecks({
      doorDirection:request.doorDirection,tithiPhase:phase,sunHouse:row.grahas?.sun?.house
    }),
    doorNakshatraCheck:request.doorDirection==null?null:
      grihaPraveshaDoorNakshatraCheck(request.doorDirection,row.nakshatra)
  };

  if(activity==="grihapraveshaApoorva"){
    profile.entryLabel="अपूर्व — नवीन गृह में प्रथम प्रवेश";
    profile.kalashuddhi="required";
    // MC 13.1 / Piyushadhara's new-house profile; keep lunar month
    // separate from Manasara's unresolved solar-sign wording.
    const month=row.calendar?.masa?.month;
    if(!VALID_MONTHS.has(month)){
      missing.push("lunar-month");
      profile.apoorvaMonth={month:month??null,status:"unavailable",source:"MC 13.1; Piyushadhara pp.437–439"};
    }else if(APOORVA_PREFERRED_MONTHS.has(month)){
      profile.apoorvaMonth={month,status:"preferred",source:"MC 13.1; Piyushadhara pp.437–439"};
    }else if(APOORVA_MEDIUM_MONTHS.has(month)){
      if(request.monthNecessityConfirmed===true){
        profile.apoorvaMonth={month,status:"medium-necessity-confirmed",source:"MC 13.1; Piyushadhara pp.437–439"};
      }else if(request.monthNecessityConfirmed===false){
        profile.apoorvaMonth={month,status:"medium-necessity-not-confirmed",source:"MC 13.1; Piyushadhara pp.437–439"};
        failed.push("apoorva-medium-month-without-necessity");
      }else{
        profile.apoorvaMonth={month,status:"medium-necessity-confirmation-required",source:"MC 13.1; Piyushadhara pp.437–439"};
        missing.push("apoorva-medium-month-necessity-confirmation");
      }
    }else if(APOORVA_GENERAL_PROHIBITIONS.has(month)){
      profile.apoorvaMonth={month,status:"generally-prohibited",source:"MC 13.1; Piyushadhara pp.437–439"};
      failed.push("apoorva-month-generally-prohibited");
    }else{
      profile.apoorvaMonth={month,status:"source-classification-not-established",source:"MC 13.1; Piyushadhara pp.437–439"};
      missing.push("apoorva-month-source-classification");
    }
    if(request.monthNecessityConfirmed!=null&&typeof request.monthNecessityConfirmed!=="boolean")
      throw new RangeError("monthNecessityConfirmed must be true, false or omitted");
    const sunRashi=row.grahas?.sun?.rashi;
    if(!Number.isInteger(sunRashi))missing.push("solar-sign");
    else if(!(sunRashi>=10||sunRashi<=3))failed.push("uttarayana");
    requirePhases(row,failed,missing);
    pending.push("other-kalashuddhi-components-balya-vardhya-and-year");
  }else if(activity==="grihapraveshaSupoorva"){
    profile.entryLabel="सुपूर्व — यात्रा से लौटकर गृहप्रवेश";
    profile.kalashuddhi="tradition-dependent";
    if(request.journeyReturnConfirmed!==true){
      if(request.journeyReturnConfirmed===false)failed.push("not-a-journey-return");
      else missing.push("journey-return-confirmation");
    }
    const tradition=request.kalashuddhiTradition;
    if(tradition==null)missing.push("kalashuddhi-tradition-choice");
    else if(tradition==="narada")requirePhases(row,failed,missing);
    else if(tradition==="vasistha"){
      if(request.journeyReturnConfirmed===true)profile.kalashuddhiExemption="Vasistha";
    }
    else throw new RangeError("kalashuddhiTradition must be narada or vasistha");
    pending.push("narada-vs-vasistha-supoorva-conflict",
      "mc-11-106-royal-victory-return-scope",
      "general-traveller-return-generalization");
  }else{
    profile.entryLabel="द्वन्द्वाभय — आपदा-पश्चात पुनर्निर्मित गृह में प्रवेश";
    profile.kalashuddhi="requires-confirmed-dvandvabhaya-scope";
    const cause=request.restorationCause;
    const allowed=["fire","flood","royal-oppression"];
    if(request.restorationConfirmed!==true){
      if(request.restorationConfirmed===false)failed.push("not-a-confirmed-restoration");
      else missing.push("calamity-restoration-confirmation");
    }
    if(cause==null)missing.push("restoration-cause");
    else if(cause==="ordinary-renovation")failed.push("ordinary-renovation-is-not-dvandvabhaya");
    else if(!allowed.includes(cause)){
      if(cause==="other-calamity")missing.push("other-calamity-source-scope");
      else throw new RangeError("Unsupported restorationCause");
    }
    // Grant the exception only after the calamity/restoration scope is
    // explicitly confirmed; ordinary renovation and unknown causes get none.
    if(request.restorationConfirmed===true&&["fire","flood","royal-oppression"].includes(cause)){
      profile.kalashuddhi="exempt-under-vasistha";
      profile.kalashuddhiExemption="Vasistha";
      profile.guruShukraAndOtherKaladoshaExemption=true;
    }
    // MC 13.2's additional southern-month allowance is recorded as source
    // metadata only; no whitelist is imposed until its exact scope is coded.
    profile.additionalTraditionalMonths=["shravana","kartika","margashirsha"];
    pending.push("precise-dvandvabhaya-month-and-nakshatra-application");
  }

  applySelectedSourceProfile(row,request,profile,failed,missing,pending);

  // A lagna value exists in the astronomical row, but the source's full
  // eligibility criteria (including difficult Vasistha terms) are not yet
  // operationally established. Keep the candidate unresolved.
  missing.push("griha-pravesha-rule-set-not-yet-public-approved");
  return {
    source:"Muhurtachintamani 13.1–6; 11.106; Piyushadhara 1945",
    status:failed.length?"base-conditions-not-met":"incomplete",
    failed,missing,pending:[...new Set(pending)],profile,
    ritual:{vastuPujaRequired:true},
    appliedCommon:{riktaTithi:RIKTA.has(phase),amavasya:row.tithi===29}
  };
}
