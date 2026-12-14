import {subtleMarriageEvidence} from "./subtle-dosha.mjs";
import {personalStrength} from "./personal.mjs";

// MC 6.52–54 (Piyushadhara 6.50–52). Same ordinals as the display-only
// getDurMuhurtaText in app.js. A row starts at the first integer ms in a slot.
export function durmuhurta({sunrise,sunset,nextSunrise},weekday){
  if(![sunrise,sunset,nextSunrise,weekday].every(Number.isSafeInteger)||
     !(sunrise<sunset&&sunset<nextSunrise)||weekday<0||weekday>6)
    throw new RangeError("Need local day and night");
  function make(a,b,ordinal,night){
    const edge=n=>a+Math.ceil((b-a)*n/15);
    return {start:edge(ordinal-1),end:edge(ordinal),ordinal,night};
  }
  const days=[[14],[9,12],[4],[8],[6,12],[4,9],[1,2]];
  const slots=days[weekday].map(n=>make(sunrise,sunset,n,false));
  if(weekday===2)slots.push(make(sunset,nextSunrise,7,true));
  return slots;
}

// MC 6.55–56 (Piyushadhara 6.53–54). One-based nakshatra numbers,
// reserving 28 for the separate Abhijit arc. Do not assume how to divide
// that unequal arc into four padas when resolving a benefic obstruction.
const pairs=[[4,28],[2,17],[21,5],[22,10],[13,26],[15,24],[19,7],[12,27]];
const opposites=list=>new Map(list.flatMap(([a,b])=>[[a,b],[b,a]]));
const five=opposites(pairs);
// MC 6.57 (Piyushadhara 6.55), non-marriage auspicious rites.
const seven=opposites([[18,8],[24,15],[20,6],[27,12],[23,16],[21,5],[1,11],
  [9,17],[13,26],[4,28],[19,7],[14,25],[2,10],[3,22]]);
export const panchaShalaka=grahas=>starVedha(grahas,five);
export const saptaShalaka=grahas=>starVedha(grahas,seven);
function starVedha(grahas,paired){
  const moon=grahas.moon,star=moon.abhijit?28:moon.nakshatra;
  const opposite=paired.get(star)??null;
  const blocked=[],uncertain=[],clearPada=[];
  for(const [key,g] of Object.entries(grahas)){
    if(key==="moon"||(g.abhijit?28:g.nakshatra)!==opposite)continue;
    if(g.nature==="malefic")blocked.push(key);
    else if(g.nature!=="benefic"||moon.abhijit||g.abhijit)uncertain.push(key);
    else if(g.pada+moon.pada===5)blocked.push(key);
    else clearPada.push(key);
  }
  return {star,opposite,blocked,uncertain,clearPada};
}

const preferred=[5,13,19,17,10,4,27,12,21,26,15];
const solarSigns=[3,11,10,8,2,1];

// Nirnayasagar edition, Vivaha 6.53 commentary, printed p.275:
 // "तौ सूर्यार्किवारौ त्रयोदशीद्वादश्योः प्रदोषौ" — Sunday/13, Saturday/12.
 // https://jainqq.org/pagetext/Muhurt_Chintamani/002342/291
export function marriageWeekdayTithi(weekday,tithi){
  if(!Number.isInteger(weekday)||weekday<0||weekday>6||!Number.isInteger(tithi)||tithi<0||tithi>29)throw new RangeError("Invalid weekday or tithi");
  const phase=tithi%15+1;
  return {grade:weekday===2?"excluded":[0,6].includes(weekday)?"intermediate":"preferred",
    pradosha:(weekday===0&&phase===13)||(weekday===6&&phase===12)};
}

// MC 6.13 and 5.24 Piyushadhara: Harishayana from Ashadha Shukla
// Ekadashi through Kartika Shukla Ekadashi. Purnimanta month labels.
// https://jainqq.org/pagetext/Muhurt_Chintamani/002342/251
// This is the ordinary-lunation seasonal screen, not a vrata boundary
// or a decision on the precise Devotthana worship time.
export function marriageHarishayana(masa,tithi){
  if(!Number.isInteger(tithi)||tithi<0||tithi>29)throw new RangeError("Invalid tithi");
  if(masa?.kind!=="ordinary"||!masa.month)return "unresolved";
  const month=masa.month;
  if(month==="ashadha")return tithi>=10&&tithi<15?"barred":"outside";
  if(["shravana","bhadrapada","ashvina"].includes(month))return "barred";
  if(month==="kartika")return tithi===10?"devotthana-unresolved":tithi<10||tithi>=15?"barred":"outside";
  if(["chaitra","vaishakha","jyeshtha","margashirsha","pausha","magha","phalguna"].includes(month))return "outside";
  return "unresolved";
}

export function vivahaConditions(row,request,decision){
  const {grahas:g,limbs,calendar,weekday}=row;
  const {failed,missing,relieved,pending,personal}=decision;
  decision.source="MC 6.12–13, 52–56, 85–88 and 5.46–47";
  if(row.durmuhurta)failed.push("durmuhurta");
  if(!preferred.includes(limbs.nakshatra))failed.push("vivaha-star");
  if(g.moon.abhijit)missing.push("vivaha-abhijit-overlap");
  if([4,9,14].includes(row.tithi%15+1)||limbs.tithi===30)failed.push("vivaha-tithi");
  const weekdayRule=marriageWeekdayTithi(weekday,row.tithi);
  decision.weekdayGrade=weekdayRule.grade;
  if(weekdayRule.grade==="excluded")failed.push("vivaha-tuesday");
  if(weekdayRule.pradosha)failed.push("vivaha-weekday-tithi-pradosha");
  decision.subtleDosha=subtleMarriageEvidence(row);
  // Evidence remains separate from the approved exclusion list; no
  // unreviewed regional profile or bala threshold is assumed.
  decision.vedha=panchaShalaka(g);
  for(const k of decision.vedha.blocked)failed.push("pancha-shalaka-"+k);
  for(const k of decision.vedha.uncertain)missing.push("pancha-shalaka-"+k);
  for(const k of decision.vedha.clearPada)relieved.push("different-pada-"+k);

  // MC 6.13, main solar reading. Piyushadhara also discusses lunar
  // alternatives and Tula after Devotthana. Do not force a Tula date.
  const month=calendar?.masa.month;
  if(!month)missing.push("vivaha-month");
  if(g.sun.rashi===7&&month==="kartika")missing.push("devotthana-and-tula-variant");
  else if(!solarSigns.includes(g.sun.rashi))failed.push("vivaha-solar-month");
  decision.harishayana=marriageHarishayana(calendar?.masa,row.tithi);
  if(decision.harishayana==="barred")failed.push("vivaha-harishayana");
  else if(decision.harishayana!=="outside")missing.push("vivaha-harishayana-boundary");
  if([5,6,7].includes(g.sun.rashi))pending.push("lunar-month-variant");
  // Guru for the bride is handled by the shared checkGuru. Both require
  // Chandra, and the groom's Sun is tested separately with vedha.
  const groom=personalStrength(row,request.groom);
  decision.groom=groom;
  for(const [label,component] of [["bride-chandra",personal.chandra],["groom-chandra",groom.chandra],
    ["groom-sun",groom.sun]]){
    if(!component||component.status==="conflict")missing.push(label);
    else if(component.status!=="favorable")failed.push(label);
  }
  pending.push("couple-specific-exceptions","remaining-vivaha-doshas");
}
