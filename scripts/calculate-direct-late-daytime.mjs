// Calendar dates only. This is not a Parana or puja-time prescription.
import {reviewAnnualDaytimeObservances} from "./annual-daytime-observance-evidence.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

export function lateAuditScope({year,location:p}) {
  return year>=2031&&year<=2040&&p?.latitude===29.5828&&p?.longitude===80.2182&&p?.elevation===1650;
}
// Only cases reviewed for the two independent selection criteria.
// The 2031 regular month was corroborated by the local calendar.
export const halaAgreementYears = new Set([2031,2032,2036,2040]);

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
  for(const [name,contentKey,title,ruleId,hinduTithi,calculationEvidence,source] of specs){
    if(name==="hala"&&!halaAgreementYears.has(year))continue;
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
      if(name==="hala"&&r.udayaCandidateDate===r.madhyahnaCandidateDate)date=r.udayaCandidateDate;
    }
    const identity={occurrenceId:[year,ruleId,contentKey].join(":"),contentKey,ruleId,ruleVersion:"1"};
    inventory.push({...identity,mode:"automatic"});
    automatic.push(date?.startsWith(year+"-")?{...identity,date,selectedDate:date,calculationStatus:"selected",calculationEvidence:nijaJitiya?"jivitputrika-nija-ashwin-before-adhika":calculationEvidence,hinduTithi}:
      {...identity,calculationStatus:"unresolved"});
    templates.push({...t,muhurtaRule:"",...(name==="hala"&&{
      description:"हलषष्ठी को हरछठ भी कहते हैं। भाद्रपद कृष्ण षष्ठी पर संतान की दीर्घायु और कल्याण की कामना से यह व्रत रखा जाता है।"
    })});
    ruleBindings.push({contentKey,ruleId,ruleVersion:"1",source});
  }
  return {year,scope:"late-year-daytime",inventory:{year,records:inventory},automatic:{year,records:automatic},catalogue:{templates},ruleBindings};
}
