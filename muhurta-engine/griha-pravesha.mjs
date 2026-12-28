// Source-aware, research-only Griha Pravesha profiles.
// These profiles deliberately do not certify a complete muhurta or expose
// public windows. Unresolved rules remain missing/pending, never guessed.
const VALID_MONTHS = new Set([
  "chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada",
  "ashvina","kartika","margashirsha","pausha","magha","phalguna"
]);
const RIKTA = new Set([4,9,14]);
const PHASE_REQUIRED = ["guruPhase","shukraPhase"];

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
  "door-direction-tithi-and-solar-cycle",
  "scan-collation-of-muhurtachintamani-pages",
  "dharmasindhu-1888-scan-collation",
  "manasara-ubhayoh-sthirarashau-meaning",
  "narada-56-718-scan-collation"
]);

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
    publicationApproved:false
  };

  if(activity==="grihapraveshaApoorva"){
    profile.entryLabel="अपूर्व — नवीन गृह में प्रथम प्रवेश";
    profile.kalashuddhi="required";
    // MC 13.1 / Piyushadhara's new-house profile; keep lunar month
    // separate from Manasara's unresolved solar-sign wording.
    const months=["magha","phalguna","vaishakha","jyeshtha"];
    const month=row.calendar?.masa?.month;
    if(!VALID_MONTHS.has(month))missing.push("lunar-month");
    else if(!months.includes(month))failed.push("apoorva-month");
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
