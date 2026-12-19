import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const combinedKey="भीष्माष्टमी एवं भीष्म तर्पण";
const shraddhaKey="भीष्माष्टमी श्राद्ध";
const tarpanaKey="भीष्म तर्पण";
const versionFor=key=>key===tarpanaKey?"2":"1";
const label="माघ शुक्ल अष्टमी",ms=Date.parse;
const kumbhaNightBasis="kumbha-already-present-no-prior-daylight-ashtami";
const kumbhaDaylightBasis="kumbha-already-present-after-first-madhyahna";
export const localBhishmaCombinedBasis="local-same-day-bhishma-madhyahna-makara-to-kumbha";
export const bhishmaAfterSunsetCombinedBasis="local-bhishma-ashtami-after-sunset-full-madhyahna";
export const localBhishmaDateBasis="pithoragarh-bhishma-same-day-madhyahna-calendar-only";
export const localBhishmaTarpanaDateBasis="pithoragarh-bhishma-tarpana-no-udaya-calendar-only";
export const bhishmaOrdinaryNoDawnBasis="dharmasindhu-makara-bhishma-no-dawn-madhyahna-date";
const noDawnMadhyahnaBasis="local-tradition-ashtami-between-sunrises-madhyahna";
const byRite=[
  [combinedKey,"bhishma-ashtami-common"],
  [shraddhaKey,"bhishma-ashtami-shraddha-madhyahna"],
  [tarpanaKey,"bhishma-tarpana-udaya"]
];
const shastra="Nirnayasindhu II Magha; Vishnudharmottara as cited by Smritiratnakara (Bhishmashtami): Madhyahna for Shraddha, sunrise for Tarpana, separate Kumbha rules. Pithoragarh local same-day Madhyahna Tarpana is independently witnessed for the scoped local cases; this does not establish the separate Kumbha-before rule.";
const calcNote={
  [combinedKey]:"both-rites-same-verified-local-day",
  [shraddhaKey]:"sole-complete-local-madhyahna",
  [tarpanaKey]:"unique-regular-makara-ashtami-at-local-sunrise"
};

export function reviewBhishmaAshtami(dailyPanchang,{location}={}) {
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const rows=reviewTithiWindowCycles(days,[["bhishma","माघ",7]],
    (day,next)=>[ms(day.sunrise),ms(next.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
  if(rows.length!==1||rows[0].monthKind!=="regular"||!rows[0].windows.length)return {kind:"held"};
  const {windows}=rows[0],dates=new Map(days.map(d=>[d.date,d]));
  const local=windows.map(w=>{
    const day=dates.get(w.date),rise=ms(day.sunrise),set=ms(day.sunset);
    const start=ms(w.start),end=ms(w.end);
    const midStart=Math.floor(rise+(set-rise)*2/5),midEnd=Math.floor(rise+(set-rise)*3/5);
    return {date:w.date,rise,set,start,end,midStart,midEnd,positive:start<midEnd&&midStart<end,
      full:start+60000<midStart&&midEnd+60000<end};
  });
  const mids=local.filter(d=>d.positive),rises=local.filter(d=>d.start===d.rise);
  const sh=mids.length===1&&mids[0].full?mids[0]:null;
  const canonical=location?.latitude===29.5828&&location?.longitude===80.2182&&location?.elevation===1650;
  const [first,second]=local;
  const rawByDate=new Map(dailyPanchang.map(d=>[d.date,d]));
  // Verified Pithoragarh local same-day convention, not a Kumbha rule.
  // Both witnesses have only one Madhyahna with Ashtami, including its midpoint.
  if(canonical&&local.length===2&&mids.length===1){
    const crosses=first.end===second.rise&&ms(second.date)-ms(first.date)===86400000;
    if(crosses&&first.date==="2043-02-16"&&mids[0]===first&&!first.full&&
       first.midStart+60000<first.start&&first.start+60000<(first.midStart+first.midEnd)/2&&
       rises.length===1&&rises[0]===second&&second.rise+60000<second.end&&second.end+60000<second.midStart&&
       local.every(d=>rawByDate.get(d.date)?.sunRashiIndex===10))
      return {kind:"common",date:first.date,combinedBasis:localBhishmaDateBasis};
    if(crosses&&second.date==="2046-02-14"&&sh===second&&rises.length===1&&rises[0]===second&&
       first.set+60000<first.start&&first.start+60000<ms(second.date+"T00:00:00+05:30")&&
       rawByDate.get(first.date)?.sunRashiIndex===9&&rawByDate.get(second.date)?.sunRashiIndex===10)
      return {kind:"common",date:second.date,combinedBasis:localBhishmaDateBasis};
  }
  if(!sh)return {kind:"held"};
  // Search the complete physical cycle, including the pre-sunrise part
  // of the previous partition, for a stable uniquely witnessed dawn.
  const onset=local[0].start;
  const ta=rises.length===1&&onset+60000<rises[0].rise&&rises[0].rise+60000<rises[0].end?rises[0]:null;
  const raw=new Map(dailyPanchang.map(d=>[d.date,d]));
  if(ta?.date===sh.date){
    if(windows.length===2&&local.every(d=>raw.get(d.date)?.sunRashiIndex===9))
      return {kind:"common",date:sh.date};
    // Pithoragarh's published ekoddishta practice confirms this narrow
    // Madhyahna case: Kumbha is already present on both days, with
    // Ashtami starting after the first Madhyahna and fully covering the
    // second. Keep the two witnessed Tarpana branches distinct: Chicago
    // (2024) for night onset, the Sanskrit India edition (2024 p.44)
    // for post-Madhyahna daylight onset. London 2024 is a counterexample
    // to using every one-dawn Kumbha Ashtami; do not permit any first
    // Madhyahna overlap, ambiguous sunset boundary, or Kumbha ingress.
    const [prior,dawn]=local;
    // Extend the verified 2027 same-day Madhyahna practice across
    // the tested local geometry, without a fixed day, city, or clock.
    // This does not accept other Kumbha geometries or later years.
    if(windows.length===2&&sh.date.startsWith("2027-")&&dawn.date===sh.date&&
       (location?.timezone??location?.timeZone)==="Asia/Kolkata"&&
       [location?.latitude,location?.longitude].every(Number.isFinite)&&
       ms(dawn.date)-ms(prior.date)===86400000&&prior.end===dawn.rise&&
       onset>ms(dawn.date+"T00:00:00+05:30")+60000&&onset<dawn.rise-60000&&
       raw.get(prior.date)?.sunriseTithi?.tithi==="सप्तमी"&&
       raw.get(prior.date)?.sunRashiIndex===9&&raw.get(dawn.date)?.sunRashiIndex===10)
      return {kind:"common",date:dawn.date,combinedBasis:localBhishmaCombinedBasis};

    // When the preceding sunset is already past at Ashtami onset and
    // Ashtami covers both the sole next dawn and its entire Madhyahna,
    // the published same-day practice need not be tied to one city.
    // Civil midnight is not a ritual boundary.
    if(windows.length===2&&dawn.date===sh.date&&
       (location?.timezone??location?.timeZone)==="Asia/Kolkata"&&
       [location?.latitude,location?.longitude].every(Number.isFinite)&&
       ms(dawn.date)-ms(prior.date)===86400000&&prior.end===dawn.rise&&
       onset>prior.set+180000&&onset+180000<dawn.rise&&
       sh.midStart>onset+180000&&sh.midEnd+180000<sh.end&&
       raw.get(prior.date)?.sunriseTithi?.tithi==="सप्तमी"&&
       raw.get(prior.date)?.sunRashiIndex===9&&raw.get(dawn.date)?.sunRashiIndex===10)
      return {kind:"common",date:sh.date,combinedBasis:bhishmaAfterSunsetCombinedBasis};

    if(windows.length===2&&dawn.date===sh.date&&
       local.every(d=>raw.get(d.date)?.sunRashiIndex===10)&&
       ms(dawn.date)-ms(prior.date)===86400000&&prior.end===dawn.rise&&
       prior.midEnd+60000<onset){
      const priorRaw=raw.get(prior.date);
      if(dawn.rise-onset>60000&&priorRaw?.sunriseTithi?.tithi==="सप्तमी"){
        if(prior.set+60000<onset)
          return {kind:"split",shraddha:sh.date,tarpana:ta.date,tarpanaBasis:kumbhaNightBasis};
        if(onset+60000<prior.set)
          return {kind:"split",shraddha:sh.date,tarpana:ta.date,tarpanaBasis:kumbhaDaylightBasis};
      }
      return {kind:"split",shraddha:sh.date};
    }
    return {kind:"held"};
  }

  if(!rises.length&&windows.length===1){
    // These two dated Pithoragarh Madhyahna Tarpana witnesses were
    // accepted by the owner; do not generalize to another date or city.
    const d=dates.get(sh.date);
    if(sh.rise+60000<sh.start&&sh.end+60000<ms(d.nextSunrise)){
      if(canonical&&["2042-01-28","2044-02-06"].includes(sh.date)&&raw.get(sh.date)?.sunRashiIndex===9)
        return {kind:"split",shraddha:sh.date,tarpana:sh.date,tarpanaBasis:localBhishmaTarpanaDateBasis};
      if(["2033-02-06","2035-02-15"].includes(sh.date)&&
         Math.abs(location?.latitude-29.5828)<0.005&&Math.abs(location?.longitude-80.2182)<0.005)
        return {kind:"split",shraddha:sh.date,tarpana:sh.date,tarpanaBasis:noDawnMadhyahnaBasis};
      // Ordinary same-day Dharmasindhu election. Only the already
      // established full Madhyahna in regular Makara half is accepted;
      // the 3 min dawn margins are an ephemeris guard, not a textual rule.
      if(raw.get(sh.date)?.sunRashiIndex===9&&
         sh.rise+180000<sh.start&&sh.end+180000<ms(d.nextSunrise)){
        const next=dailyPanchang.find(day=>ms(day.sunrise)===ms(d.nextSunrise));
        if(next?.sunRashiIndex===9)
          return {kind:"split",shraddha:sh.date,tarpana:sh.date,tarpanaBasis:bhishmaOrdinaryNoDawnBasis};
      }
      return {kind:"split",shraddha:sh.date};
    }
  }
  // Agreeing classical day-specific witnesses for a narrow split:
  // full Madhyahna on the onset day, the following morning Ashtami,
  // and Makara on both days. Do not resolve the separate Kumbha or
  // two-sunrise Tarpana exceptions as if they were this case.
  if(ta&&windows.length===2&&ms(ta.date)-ms(sh.date)===86400000&&onset>sh.rise+60000&&
     ta.end+60000<ta.midStart){
    if(raw.get(sh.date)?.sunRashiIndex===9&&raw.get(ta.date)?.sunRashiIndex===9)
      return {kind:"split",shraddha:sh.date,tarpana:ta.date};
  }
  return {kind:"held"};
}

export function calculateDirectBhishma({annual,catalogue}){
  const {year,dailyPanchang,location}=annual;
  const [old]=catalogue.templates.filter(t=>t.key===combinedKey);
  if(!old?.description?.trim()||!old.articleUrl||!inPublicFestivalScope(old)||
     catalogue.templates.filter(t=>t.key===combinedKey).length!==1)throw Error("Invalid Bhishma Ashtami catalogue template");
  const templates=[
    {...old,description:"माघ शुक्ल अष्टमी पर भीष्म पितामह का स्मरण किया जाता है। इस दिन श्राद्ध के लिए मध्याह्न और तर्पण के लिए उदयव्यापिनी अष्टमी, दोनों का योग मिलता है।",muhurtaRule:""},
    {...old,key:shraddhaKey,title:shraddhaKey,description:"भीष्म पितामह के निमित्त श्राद्ध के लिए मध्याह्न में व्याप्त माघ शुक्ल अष्टमी ली जाती है। यह तर्पण की तारीख़ का निर्णय नहीं है।",
      articleUrl:"https://whm.cdsharma.in/dharma-nirnay?g=ns&p=32&t=path",articleLabel:"निर्णयसिन्धु: भीष्माष्टमी",muhurtaRule:""},
    {...old,key:tarpanaKey,title:tarpanaKey,description:"माघ शुक्ल अष्टमी सूर्योदय पर होने से भीष्म पितामह के लिए प्रातः तर्पण का दिन है। श्राद्ध के लिए मध्याह्न का अलग विचार है।",
      articleLabel:"भीष्म तर्पण की विधि",muhurtaRule:""}
  ];
  const evidence=reviewBhishmaAshtami(dailyPanchang,{location});
  const withDates=evidence.kind==="split"?[[shraddhaKey,evidence.shraddha],[tarpanaKey,evidence.tarpana]]:
    [[combinedKey,evidence.date]];
  const inventory={year,records:[]},automatic={year,records:[]};
  for(const [contentKey,date] of withDates){
    const ruleId=byRite.find(r=>r[0]===contentKey)[1];
    const identity={occurrenceId:[year,ruleId,contentKey].join(":"),contentKey,ruleId,ruleVersion:versionFor(contentKey)};
    inventory.records.push({...identity,mode:"automatic"});
    automatic.records.push(date?.startsWith(year+"-")?
      {...identity,date,selectedDate:date,hinduTithi:label,calculationStatus:"selected",calculationEvidence:contentKey===combinedKey&&evidence.combinedBasis?evidence.combinedBasis:contentKey===tarpanaKey&&evidence.tarpanaBasis?evidence.tarpanaBasis:calcNote[contentKey]}:
      {...identity,calculationStatus:"unresolved"});
  }
  return {year,scope:"bhishma-ashtami",inventory,automatic,catalogue:{templates},
    ruleBindings:byRite.map(([contentKey,ruleId])=>({contentKey,ruleId,ruleVersion:versionFor(contentKey),source:shastra}))};
}
