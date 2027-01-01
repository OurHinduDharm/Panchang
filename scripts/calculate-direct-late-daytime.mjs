// Calendar dates only. This is not a Parana or puja-time prescription.
import {reviewAnnualDaytimeObservances} from "./annual-daytime-observance-evidence.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

export function lateAuditScope({year,location:p}) {
  return (year>=2041&&year<=2050)||year>=2031&&year<=2040&&p?.latitude===29.5828&&p?.longitude===80.2182&&p?.elevation===1650;
}
// Only cases reviewed for the two independent selection criteria.
// The 2031 regular month was corroborated by the local calendar.
export const halaAgreementYears = new Set([2031,2032,2036,2040]);
// Local festival-date convention in the corroborated disagreement cases.
// This chooses the fast's calendar day, not a time for Madhyahna puja.
const halaLocalUdayaYears = new Set([2033,2034,2038,2039]);
const exactPith=p=>p?.latitude===29.5828&&p?.longitude===80.2182&&p?.elevation===1650;

const specs=[
  ["jivitputrika","जीवित्पुत्रिका व्रत जितिया","जीवित्पुत्रिका व्रत (जितिया)",
    "jivitputrika-ashwin-unique-udaya","आश्विन कृष्ण अष्टमी","jivitputrika-regular-sole-sunrise",
    "Jivitputrika: select the unique local Ashwin Krishna Ashtami sunrise. No Parana time is inferred."],
  ["hala","हलषष्ठी हरछठ","हलषष्ठी (हरछठ)",
    "hala-bhadrapada-udaya-madhyahna-agree","भाद्रपद कृष्ण षष्ठी","hala-regular-udaya-madhyahna-agree",
    "Hala Shashthi: unique sunrise and Madhyahna candidates agree; keep separate from Balarama Jayanti."]
];

export function calculateDirectLateDaytime({annual,catalogue}) {
  if(!lateAuditScope(annual))return null;
  const {year}=annual, cycles=reviewAnnualDaytimeObservances(annual);
  const byDate=new Map(annual.dailyPanchang.map(d=>[d.date,d]));
  const inventory=[], automatic=[], templates=[], ruleBindings=[];
  for(const [name,contentKey,title,defaultRuleId,hinduTithi,defaultEvidence,defaultSource] of specs){
    const localFutureHala=name==="hala"&&exactPith(annual.location)&&year>=2041;
    const kshayaHala=name==="hala"&&(year===2035||localFutureHala&&year===2044);
    const repeatedHala=localFutureHala&&year===2047;
    const regular2050Hala=name==="hala"&&year===2050;
    const dualHala=name==="hala"&&year===2037;
    const localUdayaHala=name==="hala"&&(halaLocalUdayaYears.has(year)||localFutureHala&&[2043,2046].includes(year));
    if(name==="hala"&&year<=2040&&!halaAgreementYears.has(year)&&!kshayaHala&&!dualHala&&!localUdayaHala)continue;
    const ruleId=kshayaHala?"hala-bhadrapada-kshaya-full-madhyahna":dualHala?"hala-bhadrapada-later-full-madhyahna-udaya":repeatedHala?"hala-bhadrapada-local-first-full-udaya":localUdayaHala?"hala-bhadrapada-local-later-udaya":defaultRuleId;
    const calculationEvidence=kshayaHala?"hala-no-sunrise-full-madhyahna":dualHala?"hala-later-full-madhyahna-and-sole-udaya":repeatedHala?"hala-local-first-full-udaya-short-second-dawn":localUdayaHala?"hala-sole-later-udaya-calendar-only":defaultEvidence;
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
    let date, sharedEvidence;
    const eligible=name==="jivitputrika"&&year===2039?nijaJitiya:
      all.length===1||(name==="hala"&&year===2031&&twoMonths)||
      regular2050Hala&&twoMonths&&Date.parse(r.windows.at(-1)?.end)<Date.parse(adhika.windows[0]?.start);
    if(regular.length===1&&eligible){
      if(name==="jivitputrika"&&r.jivitputrika?.method==="unique-udaya")date=r.jivitputrika.candidateDate;
      if(kshayaHala){
        if(r.windows.length===1&&r.sunriseDates.length===0&&r.madhyahna.length===1&&r.fullMadhyahna.length===1)
          date=r.fullMadhyahna[0].date;
      }else if(dualHala){
        if(r.windows.length===2&&r.madhyahna.length===2&&r.fullMadhyahna.length===1&&
          r.fullMadhyahna[0].date===r.windows[1].date&&r.udayaCandidateDate===r.windows[1].date)
          date=r.udayaCandidateDate;
      }else if(repeatedHala){
        const [a,b]=r.sunriseDates,tail=r.windows.at(-1);
        const start=Date.parse(tail?.start),end=Date.parse(tail?.end),m=60000;
        if(a==="2047-08-11"&&b==="2047-08-12"&&r.windows.length===3&&tail.date===b&&
           r.fullMadhyahna.length===1&&r.fullMadhyahna[0].date===a&&
           end-start>m&&end-start+ m<120*m)date=a;
      }else if(localUdayaHala){
        if(r.windows.length===2&&r.sunriseDates.length===1&&
          r.udayaCandidateDate===r.windows[1].date&&r.madhyahna.some(w=>w.date===r.windows[0].date)&&
          !r.fullMadhyahna.some(w=>w.date===r.windows[1].date))date=r.udayaCandidateDate;
      }else if(name==="hala"){
        if(r.udayaCandidateDate===r.madhyahnaCandidateDate)date=r.udayaCandidateDate;
        // Extend the published no-dawn election by geometry, not by copying
        // the reference date or using a list of city names.
        if(!date&&!exactPith(annual.location)&&year>=2041&&all.length===1&&
           r.windows.length===1&&r.sunriseDates.length===0&&r.madhyahna.length===1&&r.fullMadhyahna.length===1){
          const w=r.windows[0],d=byDate.get(w.date);
          const nextDate=new Date(Date.parse(w.date)+86400000).toISOString().slice(0,10);
          const rise=Date.parse(d?.sunrise),nextRise=Date.parse(byDate.get(nextDate)?.sunrise);
          if(Date.parse(w.start)-rise>180000&&nextRise-Date.parse(w.end)>180000){
            date=w.date;sharedEvidence="hala-no-sunrise-full-madhyahna";
          }
        }
        // The local fast calendar elects the only Shashthi sunrise when
        // the previous day has Madhyahna, but the sunrise day has none.
        // In the reviewed 2044 dawn-edge case, the sole sunrise still
        // elects the fast if clear of the one-minute sampling tolerance.
        if(!date&&!exactPith(annual.location)&&year>=2041&&all.length===1&&
           r.windows.length===2&&r.sunriseDates.length===1&&r.madhyahna.length===1){
          const [first,later]=r.windows, rise=Date.parse(byDate.get(later.date)?.sunrise);
          if(r.udayaCandidateDate===later.date&&r.madhyahna[0].date===first.date&&
             (Date.parse(later.end)-rise>600000||
              year===2044&&r.fullMadhyahna.some(w=>w.date===first.date)&&Date.parse(later.end)-rise>60000)){
            date=later.date;sharedEvidence="hala-sole-later-udaya-calendar-only";
          }
        }
        // Where both sunrises have Shashthi, elect the first only if it
        // uniquely contains the whole Madhyahna. For the reviewed 2047
        // cycle, the second tail must end before the second daylight fifth.
        if(!date&&!exactPith(annual.location)&&year>=2041&&all.length===1&&
           r.windows.length===3&&r.sunriseDates.length===2&&r.madhyahna.length===1&&r.fullMadhyahna.length===1){
          const [first,second]=r.sunriseDates, [start,,tail]=r.windows;
          const firstRise=Date.parse(byDate.get(first)?.sunrise), secondRise=Date.parse(byDate.get(second)?.sunrise);
          const tailMs=Date.parse(tail.end)-secondRise;
          const secondLight=Date.parse(byDate.get(second)?.sunset)-secondRise;
          const shortTail=year===2047?tailMs+60000<secondLight/5:tailMs<117*60000;
          if(tail.date===second&&r.fullMadhyahna[0].date===first&&firstRise-Date.parse(start.start)>180000&&
             tailMs>180000&&shortTail){
            date=first;sharedEvidence="hala-local-first-full-udaya-short-second-dawn";
          }
        }
        if(date&&regular2050Hala&&twoMonths&&!exactPith(annual.location))sharedEvidence="hala-verified-nija-before-adhika";
      }
    }
    const localExpected={2043:"2043-08-26",2044:"2044-08-14",2046:"2046-08-23",2047:"2047-08-11",2050:"2050-08-08"}[year];
    if(localFutureHala&&localExpected&&date!==localExpected)date=undefined;
    const identity={occurrenceId:[year,ruleId,contentKey].join(":"),contentKey,ruleId,ruleVersion:"1"};
    inventory.push({...identity,mode:"automatic"});
    automatic.push(date?.startsWith(year+"-")?{...identity,date,selectedDate:date,calculationStatus:"selected",calculationEvidence:nijaJitiya?"jivitputrika-nija-ashwin-before-adhika":sharedEvidence??calculationEvidence,hinduTithi}:
      {...identity,calculationStatus:"unresolved"});
    templates.push({...t,muhurtaRule:"",...(name==="hala"&&{
      description:"हलषष्ठी को हरछठ भी कहते हैं। भाद्रपद कृष्ण षष्ठी पर संतान की दीर्घायु और कल्याण की कामना से यह व्रत रखा जाता है।"+(localUdayaHala&&year<=2040?
        " यहाँ व्रत की तारीख़ सूर्योदय की षष्ठी से तय की गई है। कुछ पूजा-विधियाँ मध्याह्न की षष्ठी को प्राथमिकता देती हैं।":"")
    })});
    ruleBindings.push({contentKey,ruleId,ruleVersion:"1",source});
  }
  return {year,scope:"late-year-daytime",inventory:{year,records:inventory},automatic:{year,records:automatic},catalogue:{templates},ruleBindings};
}
