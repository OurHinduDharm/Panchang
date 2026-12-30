import {bhadraResidencePeriods,bhadraMuhurtaPeriods} from "../bhadra-display-policy.mjs";
import {ceremonyScreen,ceremonyScreenIds} from "../muhurta-ceremony-screens.mjs";
import {shantiAnushthanaScreen,vrataFirstOrUdyapanaScreen} from "../devotional-muhurta.mjs";
import {panchakaRahita,tradeNakshatra,travelShoola} from "../muhurta-source-rules.mjs";
import {wholeSignHouse} from "./kundli/kundli.mjs";
import {vivahaConditions,saptaShalaka} from "./vivaha.mjs";
import {grihaPraveshaActivities,grihaPraveshaScreen} from "./griha-pravesha.mjs";
import {personalStrength} from "./personal.mjs";

const anushthana=["shantika","mangalika","paushtika"];
const vratas=["vrata-start","vrata-udyapana"];
export const activities=Object.freeze(["buy","travel","vivaha","upanayana",...ceremonyScreenIds,...grihaPraveshaActivities,...anushthana,...vratas]);
const lords=["mars","venus","mercury","moon","sun","mercury","venus","mars","jupiter","saturn","saturn","jupiter"];

function bhadra(row,solar){
  if(row.limbs.karanaName!=="विष्टि")return {state:"absent"};
  // Partitions already contain every lunar sign boundary. Evaluate the
  // existing residence rule on this constant sign and split at local sunset.
  const [{niwas}]=bhadraResidencePeriods(row.start,row.end,()=>30*(row.grahas.moon.rashi-1));
  const half=row.limbs.karanaIndex%2?"पूर्वार्ध":"उत्तरार्ध";
  const [period]=bhadraMuhurtaPeriods({...solar,start:row.start,end:row.end,niwas,bhadraHalf:half});
  return {state:period.state,reason:period.reason,niwas,half,source:"MC 1.43–45"};
}

// MC 6.86–88 (Piyushadhara 6.84–86). Local exceptions never cancel
// a different defect. No inferred Mars combustion threshold.
export function marriagePlacements(g,lagna){
  const failed=[],relieved=[],pending=[];
  const lord=lords[lagna-1];
  const flag=(id,why,exception=false)=>(exception?relieved:failed).push(id+"-"+why);
  for(const [id,p] of Object.entries(g)){
    if(p.house===7)flag(id,"seventh");
    if(p.house===1&&(p.nature==="malefic"||id==="moon"))flag(id,"first");
    if(p.house===8&&(id===lord||["jupiter","mercury","venus"].includes(id)))flag(id,id===lord?"lagna-lord-eighth":"eighth");
    if(p.house===6&&id===lord)flag(id,"lagna-lord-sixth");
  }
  if(g.saturn.house===12)flag("saturn","twelfth");
  if(g.mars.house===10)flag("mars","tenth");
  if(g.venus.house===3)flag("venus","third");
  if(g.venus.house===6)flag("venus","sixth",[4,5,6].includes(g.venus.rashi));
  if(g.mars.house===8){
    flag("mars","eighth",[3,4,6].includes(g.mars.rashi));
    if(failed.includes("mars-eighth"))pending.push("mars-asta-exception");
  }
  if([6,8,12].includes(g.moon.house))flag("moon","six-eight-twelve",g.moon.rashi===8||g.moon.navamsha===8);
  return {failed,relieved,pending,source:"MC 6.86–88"};
}

// MC 5.17–18 elective age pattern. The month is supplied explicitly:
// converting a civil birth date to a ritual month-count is tradition-dependent.
export function annaprashanaAgeEligibility({ageMonths,childSex,ageRule="mc-elective"}={}){
  if(ageRule==="grhya-primary")return {status:"unresolved",missing:["grhya-age-profile"],source:"family Grhya text required"};
  if(ageRule!=="mc-elective")throw new RangeError("Unknown Annaprashana age rule");
  const missing=[];
  if(!Number.isInteger(ageMonths)||ageMonths<1||ageMonths>12)missing.push("age-months");
  if(!["boy","girl"].includes(childSex))missing.push("child-sex");
  if(missing.length)return {status:"unresolved",missing,source:"MC 5.17–18"};
  const permitted=childSex==="boy"?[6,8,10,12]:[5,7,9,11];
  return {status:permitted.includes(ageMonths)?"eligible":"ineligible",ageMonths,childSex,
    permittedMonths:permitted,source:"MC 5.17–18"};
}

function annaprashana(row,request,day,decision){
  const {grahas:g,lagna,limbs}=row,{failed,missing,pending,relieved}=decision;
  // The family's Grhya prescription takes priority. The MC elective age
  // pattern is applied only when the user explicitly selects elective timing.
  if(!["grhya-primary","elective"].includes(request.timing)){
    missing.push("timing","age-and-readiness");
  }else if(request.timing==="grhya-primary"){
    relieved.push("grhya-primary-planet-phases");
    decision.ageEligibility=annaprashanaAgeEligibility({ageRule:"grhya-primary"});
    missing.push("grhya-age-profile");
  }else{
    requirePhases(row,decision);
    const age=annaprashanaAgeEligibility({ageMonths:request.ageMonths,childSex:request.childSex});
    decision.ageEligibility=age;
    if(age.status==="eligible"){
      const index=pending.indexOf("age-and-readiness");
      if(index!==-1)pending.splice(index,1);
    }else if(age.status==="ineligible"){
      failed.push("age-month-not-permitted");
      const index=pending.indexOf("age-and-readiness");
      if(index!==-1)pending.splice(index,1);
    }else missing.push(...age.missing,"age-and-readiness");
  }

  // MC 5.17–18 does not make the entire Krishna paksha a hard exclusion;
  // retain the explicit tithi prohibitions in the ceremony screen instead.
  if(row.start>=day.midday)failed.push("outside-forenoon");
  // "kha-shuddhi" is stated, but the commentary scope (empty tenth house
  // versus only malefic affliction) is not resolved. Do not reject every
  // occupied tenth house as if the source had defined that interpretation.
  if(Object.values(g).some(p=>p.house===10))missing.push("tenth-house-purity-scope");
  // MC 5.18 says the Moon should be free from the 1st, 6th and 8th houses;
  // no first-house exception is established by the cited root verse.
  if([1,6,8].includes(g.moon.house))failed.push("moon-inauspicious-house");
  for(const name of ["rashi","lagna"]){
    const sign=request.birth?.[name];
    if(sign==null)missing.push("birth-"+name);
    else if([lagna.rashi,lagna.navamshaRashi].some(s=>wholeSignHouse(s,sign)===8))failed.push("eighth-from-"+name);
  }
  // Both opposed nodes cannot simultaneously occupy 3/6/11. Retain
  // the placement evidence without declaring an unverified node exception.
  decision.placementMatches=Object.fromEntries(Object.entries(g).map(([k,p])=>
    [k,p.nature==="benefic"?[1,3,4,5,7,9,10].includes(p.house):p.nature==="malefic"?[3,6,11].includes(p.house):null]));
  pending.push("benefic-malefic-group-scope","historical-star-occupation");
}

function requirePhases(row,{failed,missing}){
  for(const key of ["guruPhase","shukraPhase"]){
    if(row[key]==="unknown")missing.push(key);
    else if(row[key]!=="clear")failed.push(key+"-"+row[key]);
  }
}

function checkGuru(personal,decision){
  if(!personal.guru||personal.guru.status==="conflict")decision.missing.push("personal-guru-bala");
  else if(personal.guru.status==="puja")decision.missing.push("guru-puja");
  else if(personal.guru.status!=="favorable")decision.failed.push("guru-bala");
}

export function evaluateRow(row,request,day){
  const {activity,birth={}}=request;
  if(!activities.includes(activity))throw new RangeError("Unknown muhurta activity");
  const {grahas:g,limbs,lagna,weekday,tithi,nakshatra}=row;
  const personal=personalStrength(row,activity==="vivaha"?request.bride??birth:birth);
  const panchaka=panchakaRahita({tithi,weekday,nakshatra,lagna:lagna.rashi});
  const vishti=bhadra(row,day);
  const result={failed:[],missing:[],pending:[],relieved:[],personal,panchaka,bhadra:vishti};
  const {failed,missing,pending,relieved}=result;
  const entry=grihaPraveshaActivities.includes(activity);
  if((entry||["vivaha","upanayana","annaprashana"].includes(activity)||request.require?.includes("chandra"))&&
     Object.values(g).some(p=>p.nature==="uncertain"))missing.push("graha-nature");
  function apply(screen,resolved=[]){
    result.source=screen.source;
    failed.push(...screen.failed);
    missing.push(...(screen.missing??[]));
    pending.push(...(screen.pending??[]).filter(x=>!resolved.includes(x)));
    relieved.push(...(screen.exceptions??[]),...(screen.relieved??[]));
  }
  const adhocShanti=activity==="shantika"&&request.ritualScope==="naimittika-shanti";
  const specialVrata=vratas.includes(activity)&&request.ruleScope!=="general-discretionary";
  // Keep the general MC 1.34–45 layer separate from prescribed exceptions.
  if(!adhocShanti&&!specialVrata&&!entry){
    if(row.yoga.barred)failed.push("nitya-yoga-"+limbs.yogaName);
    if(vishti.state==="avoid")failed.push("bhadra");
    if(vishti.state==="unknown")missing.push("bhadra-"+vishti.reason);
    if(vishti.state==="conditional")missing.push("bhadra-parihara-urgency-unconfirmed");
    if(vishti.state==="relief")relieved.push("bhadra-"+vishti.reason);
  }
  if(row.calendar&&!specialVrata&&!entry){
    const {masa,mahapata,kshaya,vriddhi}=row.calendar;
    // A Mahapata excludes this mangala interval. Do not extend it to japa,
    // snana, dana or a prescribed vrata. No universal day-long exclusion.
    if(!vratas.includes(activity)){
      if(activity!=="vivaha"){
        if(row.durmuhurta)failed.push("durmuhurta");
        result.vedha=saptaShalaka(g);
        for(const k of result.vedha.blocked)failed.push("sapta-shalaka-"+k);
        for(const k of result.vedha.uncertain)missing.push("sapta-shalaka-"+k);
        for(const k of result.vedha.clearPada)relieved.push("different-pada-"+k);
      }
      if(mahapata)failed.push("mahapata-"+mahapata);
      if(limbs.tithi===30)failed.push("amavasya");
      if(kshaya)failed.push("tithi-kshaya");
      if(vriddhi)failed.push("tithi-vriddhi");
      if(masa.kind!=="ordinary")failed.push("month-"+masa.kind);
    }
    if(request.month!=null&&request.month!==masa.month)missing.push("month-disagreement");
    if(request.monthKind!=null&&request.monthKind!==masa.kind)missing.push("month-kind-disagreement");
  }
  if(activity==="buy"){
    const screen=tradeNakshatra({activity,nakshatra});
    result.source=screen.source;
    if(screen.status==="prohibited")failed.push("buy-prohibited");
    if(screen.status==="not-specified")missing.push("buy-star-not-specified");
  }else if(activity==="travel"){
    result.source="MC 11.8–10,38";
    if(request.sameDayEntry===true)missing.push("destination-entry-muhurta");
    else {
      if(request.sameDayEntry!==false)missing.push("same-day-entry");
      if(request.direction==null)missing.push("direction");
      else{
        const shoola=travelShoola({weekday,nakshatra,direction:request.direction});
        result.shoola=shoola;
        if(shoola.weekdayShoola||shoola.nakshatraShoola)failed.push("direction-shoola");
      }
      if(![0,4,6,7,12,16,21,22,26].includes(nakshatra))failed.push("preferred-travel-star");
      if([4,6,8,9,12,14,15].includes(tithi%15+1)||tithi===0)failed.push("travel-tithi");
      if(!personal.tara)missing.push("birth-nakshatra");
      else if([1,3,5,7].includes(personal.tara.tara))failed.push("travel-tara");
      pending.push("other-yatra-conditions");
    }
  }else if(vratas.includes(activity)){
    apply(vrataFirstOrUdyapanaScreen({activity,ruleScope:request.ruleScope??"unknown",
      targetTithi:request.targetTithi,monthKind:row.calendar?.masa.kind??request.monthKind,
      sunrise:day.sunrise,sunset:day.sunset,tithis:day.tithis,
      guruPhase:row.guruPhase,shukraPhase:row.shukraPhase}),["nitya-yoga-early-ghati","bhadra-exceptions"]);
    if(!specialVrata){
      const target=request.targetTithi;
      if(!Number.isInteger(target)||target<0||target>29)missing.push("target-tithi");
      else if(tithi!==target)failed.push("outside-target-tithi");
    }
  }else if(anushthana.includes(activity)){
    apply(shantiAnushthanaScreen({activity,ritualScope:request.ritualScope,nakshatra,abhijit:g.moon.abhijit,
      sunHouse:g.sun.house,moonHouse:g.moon.house,jupiterHouse:g.jupiter.house,
      guruPhase:row.guruPhase,shukraPhase:row.shukraPhase}));
    if(result.pending.includes("maitra-reading-variant"))missing.push("maitra-reading");
  }else if(activity==="vivaha"||activity==="upanayana"){
    requirePhases(row,result);
    checkGuru(personal,result);
    if(activity==="vivaha"){
      apply(marriagePlacements(g,lagna.rashi));
      vivahaConditions(row,request,result);
      if(lagna.navamshaPart===9){
        if(lagna.navamshaRashi===lagna.rashi)relieved.push("vargottama-last-navamsha");
        else failed.push("last-navamsha");
      }
      const movable=r=>[1,4,7,10].includes(r);
      if([7,10].includes(g.moon.rashi)&&movable(lagna.rashi)&&movable(lagna.navamshaRashi))
        failed.push("movable-lagna-and-navamsha");
    }else{
      result.source="MC 5.40–41,46–48";
      if(![0,1,3,4,5].includes(weekday))failed.push("weekday");
      if(![2,3,5,10,11,12].includes(tithi%15+1)||tithi>19)failed.push("upanayana-tithi");
      // Piyushadhara explicitly lists the five excluded stars and
      // the last third of daylight. Branch-specific variants stay separate.
      if([1,2,9,15,17].includes(nakshatra))failed.push("upanayana-star");
      if(g.sun.rashi>=4&&g.sun.rashi<=9)failed.push("dakshinayana");
      if(row.start>=day.sunset)failed.push("night");
      else if(row.start>=day.aparahna)failed.push("aparahna");
      const lord=lords[lagna.rashi-1];
      for(const [id,p] of Object.entries(g)){
        if([6,8].includes(p.house)&&["venus","jupiter","moon",lord].includes(id))failed.push(id+"-six-eight");
        if(p.house===12&&["moon","venus"].includes(id))failed.push(id+"-twelfth");
        if([1,5,8].includes(p.house)&&p.nature==="malefic")failed.push(id+"-malefic-placement");
      }
      pending.push("age-season-shakha","anadhyaya-and-other-conditions");
    }
  }else if(entry){
    const screen=grihaPraveshaScreen(row,request);
    result.grihaPravesha=screen.profile;
    result.ritual=screen.ritual;
    result.appliedCommon=screen.appliedCommon;
    apply(screen);
  }else{
    const screen=ceremonyScreen(activity,{weekday,tithi,nakshatra,lagna:lagna.rashi,
      ayana:g.sun.rashi>=10||g.sun.rashi<=3?"U":"D",month:row.calendar?row.calendar.masa.month:request.month});
    apply(screen,activity==="annaprashana"?["birth-relative-lagna-navamsa","planetary-houses","tithi-kshaya"]:[]);
    if(activity==="annaprashana")annaprashana(row,request,day,result);
    if(activity==="devapratishtha")requirePhases(row,result);
    if(activity==="akshararambha"){
      if(request.inFifthYear!==true)missing.push("fifth-year");
      else result.pending=result.pending.filter(x=>x!=="fifth-year");
    }
  }
  // Optional additional filters, never universal vetoes. Janma may be
  // expressly permitted by an individual rite.
  for(const name of request.require??[]){
    if(name==="panchaka"){if(!panchaka.clear)failed.push("panchaka-"+panchaka.defect);continue}
    if(!["tara","chandra"].includes(name))throw new RangeError("Unknown personal filter");
    const status=personal[name]?.status;
    if(!status||status==="conflict"||status==="janma")missing.push(name+"-context");
    else if(status!=="favorable")failed.push(name+"-bala");
  }
  result.status=failed.length?"excluded":missing.length?"unresolved":"matched";
  return result;
}
