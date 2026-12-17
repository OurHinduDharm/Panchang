// Calendar dates only. This is not a Parana or puja-time prescription.
import {reviewAnnualDaytimeObservances} from "./annual-daytime-observance-evidence.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

export function lateAuditScope({year,location:p}) {
  return year>=2031&&year<=2040&&p?.latitude===29.5828&&p?.longitude===80.2182&&p?.elevation===1650;
}
// Only cases reviewed for the two independent selection criteria.
// The 2031 regular month was corroborated by the local calendar.
export const halaAgreementYears = new Set([2031,2032,2036,2040]);
// Local festival-date convention in the corroborated disagreement cases.
// This chooses the fast's calendar day, not a time for Madhyahna puja.
const halaLocalUdayaYears = new Set([2033,2034,2038,2039]);

const specs=[
  ["jivitputrika","जीवित्पुत्रिका व्रत जितिया","जीवित्पुत्रिका व्रत (जितिया)",
    "jivitputrika-ashwin-unique-udaya","आश्विन कृष्ण अष्टमी","jivitputrika-regular-sole-sunrise",
    "Jivitputrika: unique local Ashwin Krishna Ashtami at sunrise, corroborated by published calendar examples."],
  ["hala","हलषष्ठी हरछठ","हलषष्ठी (हरछठ)",
    "hala-bhadrapada-udaya-madhyahna-agree","भाद्रपद कृष्ण षष्ठी","hala-regular-udaya-madhyahna-agree",
    "Hala Shashthi: unique sunrise and Madhyahna candidates agree; keep separate from Balarama Jayanti."]
];

export function calculateDirectLateDaytime({annual,catalogue}) {
  if(!lateAuditScope(annual))return null;
  const {year}=annual, cycles=reviewAnnualDaytimeObservances(annual);
  const inventory=[], automatic=[], templates=[], ruleBindings=[];
  for(const [name,contentKey,title,defaultRuleId,hinduTithi,defaultEvidence,defaultSource] of specs){
    const kshayaHala=name==="hala"&&year===2035;
    const dualHala=name==="hala"&&year===2037;
    const localUdayaHala=name==="hala"&&halaLocalUdayaYears.has(year);
    if(name==="hala"&&!halaAgreementYears.has(year)&&!kshayaHala&&!dualHala&&!localUdayaHala)continue;
    const ruleId=kshayaHala?"hala-bhadrapada-kshaya-full-madhyahna":dualHala?"hala-bhadrapada-later-full-madhyahna-udaya":localUdayaHala?"hala-bhadrapada-local-later-udaya":defaultRuleId;
    const calculationEvidence=kshayaHala?"hala-no-sunrise-full-madhyahna":dualHala?"hala-later-full-madhyahna-and-sole-udaya":localUdayaHala?"hala-sole-later-udaya-calendar-only":defaultEvidence;
    const source=kshayaHala?"Hala Shashthi: complete Madhyahna when the tithi spans no local sunrise, in the reviewed local case.":dualHala?"Hala Shashthi: the reviewed later day has both the sole complete Madhyahna and the sole sunrise.":localUdayaHala?"Hala Shashthi: local fast calendar uses the sole later sunrise in the reviewed split cases, without prescribing puja timing.":defaultSource;
    const matches=catalogue.templates.filter(t=>t.key===contentKey);
    const [t]=matches;
    if(matches.length!==1||t.title!==title||!inPublicFestivalScope(t))throw Error("Invalid late-year observance template: "+contentKey);
    const all=cycles.filter(c=>c.name===name);
    const regular=all.filter(c=>c.monthKind==="regular");
    const [r]=regular;
    const adhika=all.find(c=>c.monthKind==="adhika");
    const twoMonths=regular.length===1&&all.length===2&&adhika;
    // The witnessed Purnimanta sequence has nija Ashtami before the
    // intercalary one. Use the existing sunrise rule only on nija Ashwin.
    const nijaJitiya=name==="jivitputrika"&&year===2039&&twoMonths&&
      Date.parse(r.windows.at(-1)?.end)<Date.parse(adhika.windows[0]?.start);
    let date;
    const eligible=name==="jivitputrika"&&year===2039?nijaJitiya:
      all.length===1||(name==="hala"&&year===2031&&twoMonths);
    if(regular.length===1&&eligible){
      if(name==="jivitputrika"&&r.jivitputrika?.method==="unique-udaya")date=r.jivitputrika.candidateDate;
      if(kshayaHala){
        if(r.windows.length===1&&r.sunriseDates.length===0&&r.madhyahna.length===1&&r.fullMadhyahna.length===1)
          date=r.fullMadhyahna[0].date;
      }else if(dualHala){
        if(r.windows.length===2&&r.madhyahna.length===2&&r.fullMadhyahna.length===1&&
          r.fullMadhyahna[0].date===r.windows[1].date&&r.udayaCandidateDate===r.windows[1].date)
          date=r.udayaCandidateDate;
      }else if(localUdayaHala){
        if(r.windows.length===2&&r.sunriseDates.length===1&&
          r.udayaCandidateDate===r.windows[1].date&&r.madhyahna.some(w=>w.date===r.windows[0].date)&&
          !r.fullMadhyahna.some(w=>w.date===r.windows[1].date))date=r.udayaCandidateDate;
      }else if(name==="hala"&&r.udayaCandidateDate===r.madhyahnaCandidateDate)date=r.udayaCandidateDate;
    }
    const identity={occurrenceId:[year,ruleId,contentKey].join(":"),contentKey,ruleId,ruleVersion:"1"};
    inventory.push({...identity,mode:"automatic"});
    automatic.push(date?.startsWith(year+"-")?{...identity,date,selectedDate:date,calculationStatus:"selected",calculationEvidence:nijaJitiya?"jivitputrika-nija-ashwin-before-adhika":calculationEvidence,hinduTithi}:
      {...identity,calculationStatus:"unresolved"});
    templates.push({...t,muhurtaRule:"",...(name==="hala"&&{
      description:"हलषष्ठी को हरछठ भी कहते हैं। भाद्रपद कृष्ण षष्ठी पर संतान की दीर्घायु और कल्याण की कामना से यह व्रत रखा जाता है।"+(localUdayaHala?
        " यहाँ व्रत की तारीख़ सूर्योदय की षष्ठी से तय की गई है। कुछ पूजा-विधियाँ मध्याह्न की षष्ठी को प्राथमिकता देती हैं।":"")
    })});
    ruleBindings.push({contentKey,ruleId,ruleVersion:"1",source});
  }
  return {year,scope:"late-year-daytime",inventory:{year,records:inventory},automatic:{year,records:automatic},catalogue:{templates},ruleBindings};
}
