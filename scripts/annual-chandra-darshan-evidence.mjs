// Offline-only Chandra Darshan evidence. No source calendar date is fed
// into the prediction; historical dates are compared afterwards.
// Yallop, NAO Technical Note 69 (1997/1998), eqs. 3.8–3.10 and q test.
// https://webspace.science.uu.nl/~gent0113/islam/downloads/naotn_69.pdf
// USNO: https://aa.usno.navy.mil/faq/crescent
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {getAyanamsa} from "./annual-panchang-engine.mjs";
const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
const ms=Date.parse, iso=t=>new Date(t).toISOString(), deg=Math.PI/180;
const dayMs=86400000, localDate=t=>iso(t+330*60000).slice(0,10);
const validNumber=v=>typeof v==="number"&&Number.isFinite(v);

export function yallopClass(arcv,width){
  if(!validNumber(arcv)||!validNumber(width)||width<0||width>35)return null;
  const q=(arcv-(11.8371-6.3226*width+0.7319*width**2-0.1018*width**3))/10;
  return {q,category:q>0.216?"A":q>-0.014?"B":q>-0.160?"C":q>-0.232?"D":q>-0.293?"E":"F"};
}

// Odeh, Experimental Astronomy 18, 39–64 (2004), eq. 2.
// https://doi.org/10.1007/s10686-005-9002-5
// Inputs are airless topocentric quantities, not Yallop's geocentric ARCV.
export function odehClass(arcv,width){
  if(!validNumber(arcv)||!validNumber(width)||width<0||width>35)return null;
  const v=arcv-(7.1651-6.3226*width+0.7319*width**2-0.1018*width**3);
  return {v,category:v>=5.65?"A":v>=2?"B":v>=-0.96?"C":"D"};
}

function topocentricOdeh(engine,observer,t,moon){
  const sun=engine.Equator("Sun",t,observer,true,true);
  const sunAlt=engine.Horizon(t,observer,sun.ra,sun.dec).altitude;
  const moonAlt=engine.Horizon(t,observer,moon.ra,moon.dec).altitude;
  const cosElongation=Math.sin(moon.dec*deg)*Math.sin(sun.dec*deg)+
    Math.cos(moon.dec*deg)*Math.cos(sun.dec*deg)*Math.cos((moon.ra-sun.ra)*15*deg);
  const arcl=Math.acos(Math.max(-1,Math.min(1,cosElongation)))/deg;
  const sd=Math.asin(1737.4/(moon.dist*149597870.7))/deg*60;
  const width=sd*(1-Math.cos(arcl*deg)),arcv=moonAlt-sunAlt;
  const visibility=odehClass(arcv,width);
  return visibility?{...visibility,arcl,arcv,widthArcminutes:width,
    nakedEyeCandidate:visibility.category==="A"&&moonAlt>0,
    possibleNakedEyeCandidate:["A","B"].includes(visibility.category)&&moonAlt>0}:null;
}

function geoPosition(engine,body,t,observer){
  const vector=engine.GeoVector(body,t,true);
  const eq=engine.EquatorFromVector(engine.RotateVector(engine.Rotation_EQJ_EQD(t),vector));
  return {vector,altitude:engine.Horizon(t,observer,eq.ra,eq.dec).altitude,distance:eq.dist};
}

export function crescentEvening(engine,observer,date,newMoon){
  const fail=reason=>({date,reason,visibility:null,publishable:false});
  if(!engine||!observer||!Number.isFinite(ms(newMoon)))return fail("ephemeris-or-conjunction-unavailable");
  const start=ms(date+"T00:00:00+05:30"),end=start+dayMs;
  if(!Number.isFinite(start)||localDate(start)!==date)return fail("invalid-local-date");
  try{
    const sunset=engine.SearchRiseSet("Sun",observer,-1,new Date(start),1,0)?.date?.getTime();
    if(!(sunset>=start&&sunset<end))return fail("local-sunset-unavailable");
    const ageHours=(sunset-ms(newMoon))/3600000;
    if(ageHours<0)return {...fail("before-conjunction"),sunset:iso(sunset),ageHours};
    const sunAtSet=engine.Equator("Sun",new Date(sunset),observer,true,true);
    const moonAtSet=engine.Equator("Moon",new Date(sunset),observer,true,true);
    const moonAltitudeAtSunset=engine.Horizon(new Date(sunset),observer,moonAtSet.ra,moonAtSet.dec).altitude;
    // A next-day moonset must not be confused with a positive evening lag.
    const moonset=engine.SearchRiseSet("Moon",observer,-1,new Date(sunset),0.25,0)?.date?.getTime();
    if(!Number.isFinite(moonset)||moonset<=sunset||moonset-sunset>6*3600000||moonAltitudeAtSunset<-1)
      return {...fail("no-positive-evening-moonset-window"),sunset:iso(sunset),ageHours,moonAltitudeAtSunset};
    // Ritual display comparison: geometric topocentric lunar center at
    // altitude zero, without refraction or limb correction. Do not replace
    // the physical upper-limb moonset used by the Yallop best-time model.
    let displayMoonset=null;
    try{
      const center=engine.SearchAltitude("Moon",observer,-1,new Date(sunset),0.25,0)?.date?.getTime();
      if(Number.isFinite(center)&&center>sunset&&center<=moonset&&center-sunset<=6*3600000)
        displayMoonset=iso(center);
    }catch(error){/* no display window; preserve physical evidence */}
    const best=sunset+(moonset-sunset)*4/9,t=new Date(best);
    const sun=geoPosition(engine,"Sun",t,observer),moon=geoPosition(engine,"Moon",t,observer);
    const arcl=engine.AngleBetween(sun.vector,moon.vector),arcv=moon.altitude-sun.altitude;
    // Yallop's semi-topocentric W': geocentric elongation and the
    // parallax-corrected lunar semidiameter, not topocentric elongation.
    const parallax=Math.asin(6378.137/(moon.distance*149597870.7))/deg;
    const sd=0.27245*parallax*60;
    const width=sd*(1+Math.sin(moon.altitude*deg)*Math.sin(parallax*deg))*(1-Math.cos(arcl*deg));
    const visibility=yallopClass(arcv,width);
    if(!visibility)return fail("invalid-visibility-geometry");
    const topMoon=engine.Equator("Moon",t,observer,true,true);
    const topMoonAltitude=engine.Horizon(t,observer,topMoon.ra,topMoon.dec).altitude;
    let odeh=null;
    try{odeh=topocentricOdeh(engine,observer,t,topMoon);}catch(error){/* comparison only */}
    return {date,sunset:iso(sunset),moonset:iso(moonset),displayMoonset,bestTime:iso(best),odeh,
      ageHours,lagMinutes:(moonset-sunset)/60000,moonAltitudeAtSunset,topMoonAltitude,
      arcl,arcv,widthArcminutes:width,visibility,
      nakedEyeCandidate:["A","B"].includes(visibility.category)&&topMoonAltitude>0,
      publishable:false};
  }catch(error){return fail("ephemeris-calculation-failed");}
}

// Verify that the preceding lunation had no sidereal solar ingress and
// the new one has exactly one. The forward solar motion and the <32-day
// lunation bound make the two adjacent sign numbers sufficient.
function ordinaryAfterAdhika(engine,boundary,month){
  try{
    const current=engine.SearchMoonPhase(0,new Date(boundary-2*dayMs),4)?.date?.getTime();
    if(!Number.isFinite(current)||Math.abs(current-boundary)>=2*3600000)return false;
    const previous=engine.SearchMoonPhase(0,new Date(current-32*dayMs),6)?.date?.getTime();
    const next=engine.SearchMoonPhase(0,new Date(current+26*dayMs),6)?.date?.getTime();
    if(![current-previous,next-current].every(span=>span>26*dayMs&&span<32*dayMs))return false;
    const sign=t=>{
      const d=new Date(t),lon=(engine.SunPosition(d).elon-getAyanamsa(d)+360)%360;
      return Math.floor(lon/30);
    };
    const named=months.indexOf(month);
    return named>=0&&sign(next)===named&&sign(current)===(named+11)%12&&sign(previous)===sign(current);
  }catch(error){return false;}
}

// The optical window can extend into January. Accept only matching,
 // explicitly supplied consecutive next-year evidence; do not invent days.
function crescentReviewDays(annual,next,engine){
  const fields=["latitude","longitude","elevation","timezone","timezoneOffset"];
  const prefix=next?.dailyPanchang?.slice(0,5);
  const valid=next?.year===annual.year+1&&!!annual.location&&!!next.location&&
    annual.library===next.library&&fields.every(k=>annual.location[k]===next.location[k])&&
    prefix?.length===5&&prefix.every((d,i)=>d.date===next.year+"-01-0"+(i+1))&&
    annual.dailyPanchang.at(-1)?.date===annual.year+"-12-31";
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts([
    ...annual.dailyPanchang,...(valid?prefix:[])
  ]));
  // At an Adhika boundary the noon label may retain the ordinary month
  // even though the physical Shukla Pratipada has already started.
  // Use a unique actual sunrise witness from that same complete tithi
  // cycle. At its exit, also require explicit solar-ingress corroboration.
  const matches=d=>d.tithis.some(t=>t.index===0);
  for(let i=0;i<days.length;i++){
    if(!matches(days[i]))continue;
    const first=i;
    while(i+1<days.length&&matches(days[i+1]))i++;
    const cycle=days.slice(first,i+1);
    if(first===0||i+1>=days.length||!days.slice(first-1,i+1).every((d,j)=>completeDay(d,days[first+j])))continue;
    const labels=new Set(cycle.filter(d=>d.tithis[0]?.index===0&&ms(d.tithis[0].startTime)===ms(d.sunrise)).map(d=>d.sunriseMasa));
    if(labels.size!==1)continue;
    const label=[...labels][0];
    const onset=cycle[0],idx=onset.tithis.findIndex(t=>t.index===0);
    const noon=ms(onset.date+"T06:30:00Z"),part=onset.tithis[idx];
    if(idx<=0||onset.tithis[idx-1].index!==29||!(ms(part.startTime)<=noon&&noon<ms(part.endTime)))continue;
    const entering=label?.startsWith("अधिक ")&&onset.masa===label.slice("अधिक ".length);
    const leaving=cycle.length===2&&onset.sunriseMasa===onset.masa&&onset.masa==="अधिक "+label&&
      cycle[1].masa===label&&cycle[1].tithis[0]?.index===0&&
      ms(part.endTime)===ms(cycle[1].sunrise)&&ordinaryAfterAdhika(engine,ms(part.startTime),label);
    if(entering||leaving)days[first]={...onset,masa:label};
  }
  return days;
}
export function reviewAnnualChandraDarshan(annual,engine=null,{next=null}={}){
  const days=crescentReviewDays(annual,next,engine);
  const byDate=new Map(days.map((d,i)=>[d.date,i]));
  const location=annual.location;
  let observer=null;
  if(engine&&location&&[location.latitude,location.longitude,location.elevation].every(validNumber)&&
      Math.abs(location.latitude)<=63&&Math.abs(location.longitude)<=180&&
      location.elevation>=-500&&location.elevation<=10000&&location.timezone==="Asia/Kolkata")
    observer=new engine.Observer(location.latitude,location.longitude,location.elevation);
  const cycles=reviewTithiWindowCycles(days,months.map(m=>[m,m,0]),
    (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
  return cycles.filter(c=>!next||c.firstEvidenceDate.startsWith(annual.year+"-")).map(cycle=>{
    const base={month:cycle.month,monthKind:cycle.monthKind,firstEvidenceDate:cycle.firstEvidenceDate,
      tithiCycle:cycle,selectedDate:null,publishable:false};
    if(!cycle.windows.length)return {...base,reason:"incomplete-pratipada-cycle",evenings:[]};
    const transition=ms(cycle.windows[0].start);
    const startDate=localDate(transition),i=byDate.get(startDate);
    if(i===undefined||i+4>=days.length||!days.slice(i,i+4).every((d,j)=>completeDay(d,days[i+j+1])))
      return {...base,reason:"complete-consecutive-evenings-required",evenings:[]};
    let newMoon=null;
    if(observer){
      try{
        const found=engine.SearchMoonPhase(0,new Date(transition-2*dayMs),4)?.date?.getTime();
        // Guard against pairing the wrong conjunction or a corrupt partition.
        if(Number.isFinite(found)&&Math.abs(found-transition)<2*3600000)newMoon=iso(found);
      }catch(error){/* hold this cycle */}
    }
    const evenings=days.slice(i,i+4).map(d=>{
      const dusk=ms(d.sunset),tithi=d.tithis.find(t=>ms(t.startTime)<=dusk&&dusk<ms(t.endTime));
      const evidence={date:d.date,panchangSunset:d.sunset,sunsetTithiIndex:tithi?.index??null,
        afterPratipadaBoundary:dusk>=transition,publishable:false};
      return observer&&newMoon?{...evidence,...crescentEvening(engine,observer,d.date,newMoon)}:evidence;
    });
    const first=evenings.find(e=>e.nakedEyeCandidate);
    return {...base,pratipadaBoundary:iso(transition),newMoon,evenings,
      physicalCandidateDate:first?.date??null,
      reason:!observer?"independent-ephemeris-not-requested-or-observer-unavailable":!newMoon?"conjunction-crosscheck-failed":
        first?"visibility-candidate-not-shastriya-approval":"no-naked-eye-candidate-in-complete-window"};
  });
}


// Mudgala Purana 4.6.111–112: Shukla Dwitiya namaskara, with a
// sayahna narrative. Day's fifth part is sayahna in Kalatattvavivechana.
// Keep this explicit interpretive review apart from first optical visibility.
// General Dharmasindhu precedence is separately identified below.
// Dharmasindhu, first pariccheda, general tithi decision and
// Dwitiya decision: precedence of the karmakala, then pairing with Tritiya.
// This is an explicitly labelled general-rule interpretation, not a
// Chandra Darshan-specific exception quoted from Mudgala Purana.
export function reviewDwitiyaPrecedence(windows,sayahnaWindows,byDate){
  const held=reason=>({candidateDate:null,method:null,reason});
  if(!windows.length)return held("complete-dwitiya-partition-required");
  const dates=[...new Set(windows.map(w=>w.date))].sort();
  if(dates.length>3||dates.some((date,i)=>i&&ms(date)-ms(dates[i-1])!==dayMs)||
      windows.some(w=>{
        const day=byDate.get(w.date),rise=ms(day?.sunrise),set=ms(day?.sunset);
        return !(rise<set)||!(ms(w.start)>=rise&&ms(w.end)>ms(w.start));
      }))return held("incomplete-or-nonconsecutive-day-evidence");
  const overlaps=[...new Set(sayahnaWindows.map(w=>w.date))].sort();
  if(overlaps.some(date=>!dates.includes(date)))return held("inconsistent-sayahna-evidence");
  if(overlaps.length===1)return {candidateDate:overlaps[0],method:"unique-sayahna",reason:"unique-sayahna-dwitiya-needs-final-source-approval"};
  if(overlaps.length===2&&ms(overlaps[1])-ms(overlaps[0])===dayMs)
    return {candidateDate:overlaps[1],method:"paraviddha-dual-sayahna",reason:"general-dharmasindhu-precedence-needs-observance-approval"};
  if(overlaps.length===0){
    // Sakalya fallback requires an actual sunrise witness, not a guessed
    // date when both ritual windows and sunrise presence are missing.
    const sunriseDates=dates.filter(date=>windows.some(w=>w.date===date&&ms(w.start)===ms(byDate.get(date).sunrise)));
    if(sunriseDates.length===1||(sunriseDates.length===2&&ms(sunriseDates[1])-ms(sunriseDates[0])===dayMs))
      return {candidateDate:sunriseDates.at(-1),method:"sakalya-paraviddha-no-sayahna",reason:"general-sakalya-fallback-needs-observance-approval"};
  }
  return held("unresolved-sayahna-or-sunrise-evidence");
}

export function reviewAnnualDwitiyaNamaskara(annual,physical=[]){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
  const byDate=new Map(days.map(d=>[d.date,d]));
  const cycles=reviewTithiWindowCycles(days,months.map(m=>[m,m,1]),
    (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
  return cycles.map(c=>{
    const sayahnaWindows=c.windows.flatMap(w=>{
      const d=byDate.get(w.date),rise=ms(d?.sunrise),set=ms(d?.sunset);
      if(!(rise<set))return [];
      const start=Math.max(ms(w.start),rise+4*(set-rise)/5),end=Math.min(ms(w.end),set);
      return start<end?[{date:w.date,start:iso(start),end:iso(end)}]:[];
    });
    const sunsetDates=[...new Set(c.windows.filter(w=>{
      const set=ms(byDate.get(w.date)?.sunset);
      return ms(w.start)<=set&&set<ms(w.end);
    }).map(w=>w.date))];
    const dates=[...new Set(sayahnaWindows.map(w=>w.date))];
    const precedence=reviewDwitiyaPrecedence(c.windows,sayahnaWindows,byDate);
    const paired=physical.filter(p=>p.month===c.month&&p.monthKind===c.monthKind&&
      ms(c.firstEvidenceDate)-ms(p.firstEvidenceDate)>=0&&ms(c.firstEvidenceDate)-ms(p.firstEvidenceDate)<=3*dayMs);
    const physicalCandidateDate=paired.length===1?paired[0].physicalCandidateDate??null:null;
    return {...c,source:"Mudgala Purana 4.6.111–112",sayahnaWindows,sunsetDates,
      shastriyaCandidateDate:dates.length===1?dates[0]:null,physicalCandidateDate,
      generalRuleCandidateDate:precedence.candidateDate,generalRuleMethod:precedence.method,
      generalRuleReason:precedence.reason,
      selectedDate:null,publishable:false,status:"manual-review",
      reason:!c.windows.length?c.reason:dates.length===0?"no-sayahna-overlap-needs-exception-review":
        dates.length>1?"two-sayahna-overlaps-needs-precedence-review":"unique-sayahna-dwitiya-needs-final-source-approval"};
  });
}

export function chandraDarshanComponent(event,title,rows){
  if(!["चन्द्र दर्शन","चंद्र दर्शन","अधिक चैत्र चन्द्र दर्शन"].includes(title))return null;
  const label=String(event.hinduTithi??"");
  const adhika=label.startsWith("अधिक ");
  const [month,paksha]=label.replace(/^अधिक /,"").split(" ");
  if(!months.includes(month)||paksha!=="शुक्ल"||!(/प्रतिपदा|द्वितीया|तृतीया/.test(label)))return null;
  return {title,ruleId:"chandra-darshan-shukla-dwitiya-sayahna-review",
    occurrences:rows.filter(r=>r.month===month&&r.monthKind===(adhika?"adhika":"regular")),
    selectedDate:null,publishable:false};
}
