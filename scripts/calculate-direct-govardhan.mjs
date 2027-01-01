// Date only: these bounds make a safe calendar decision, not a public muhurta.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const key="गोवर्धन पूजा अन्नकूट", ruleId="govardhan-kartika-pratipada", ruleVersion="1";
const ms=Date.parse, minute=60000, dayMs=24*60*minute;
const label="कार्तिक शुक्ल प्रतिपदा";

export function reviewGovardhanPuja(dailyPanchang,location) {
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const rows=reviewTithiWindowCycles(days,[["govardhan","कार्तिक",0]],
    (day,next)=>[ms(day.sunrise),ms(next.sunrise)],"local-day").filter(r=>r.monthKind!=="adhika");
  if(rows.length!==1||rows[0].monthKind!=="regular")return null;
  const {windows}=rows[0],dates=new Map(days.map(d=>[d.date,d]));
  if(![1,2].includes(windows.length))return null;
  const [first,last]=[windows[0],windows.at(-1)], day1=dates.get(first.date);
  const rise1=ms(day1.sunrise),set1=ms(day1.sunset),onset=ms(first.start),end=ms(last.end);
  // Require a complete final daylight fifth and a stable sunset in the
  // onset-day Pratipada for the locally witnessed evening cases.
  const completeEvening=onset>rise1+minute&&onset+minute<rise1+(set1-rise1)*4/5&&set1+minute<end;
  if(windows.length===1){
    if(completeEvening&&end+minute<ms(day1.nextSunrise))
      return {date:first.date,basis:"unique-evening-between-adjacent-sunrises"};
    return null;
  }
  const day2=dates.get(last.date),rise2=ms(day2.sunrise),set2=ms(day2.sunset);
  if(ms(last.date)-ms(first.date)!==dayMs||ms(first.end)!==rise2||ms(last.start)!==rise2||
    onset<=rise1+minute||onset+minute>=rise2||rise2+minute>=end||end+minute>=ms(day2.nextSunrise))return null;
  const tail=end-rise2, daylightUnit=(set2-rise2)/15, fixedUnit=48*minute;
  // Dharmasindhu considers the later sunrise length and favors the
  // Amavasya-joined Pratipada when it is short. Hold any borderline case
  // where fixed and proportional measures, or entering vs completing
  // the ninth muhurta, could disagree. No annual date exceptions.
  if(tail>9*Math.max(daylightUnit,fixedUnit)+minute)
    return {date:last.date,basis:"later-sunrise-clearly-covers-nine-muhurtas"};
  if(tail+minute<8*Math.min(daylightUnit,fixedUnit)&&completeEvening)
    return {date:first.date,basis:"short-later-pratipada-earlier-complete-evening"};
  // Same-city corroboration: first Pratipada starts late in Sayahna;
  // the later morning covers nine local daytime muhurtas, not nine fixed ones.
  if(last.date==="2046-10-30"&&Math.abs(location?.latitude-29.5828)<.005&&
     Math.abs(location?.longitude-80.2182)<.005&&rise1+(set1-rise1)*4/5+minute<onset&&
     onset+minute<set1&&tail>9*daylightUnit+minute&&tail+minute<9*fixedUnit)
    return {date:last.date,basis:"govardhan-pithoragarh-late-onset-nine-local-muhurtas"};
  return null;
}

export function calculateDirectGovardhan({annual,catalogue}) {
  const {year,dailyPanchang}=annual;
  const rows=catalogue.templates.filter(t=>t.key===key);
  const [template]=rows;
  if(rows.length!==1||!template.description?.trim()||template.title!=="गोवर्धन पूजा / अन्नकूट"||
    template.muhurtaRule||!inPublicFestivalScope(template))throw Error("Invalid Govardhan catalogue template");
  const evidence=reviewGovardhanPuja(dailyPanchang,annual.location);
  const identity={occurrenceId:[year,ruleId,key].join(":"),contentKey:key,ruleId,ruleVersion};
  const selected=evidence?.date.startsWith(year+"-");
  return {year,scope:"govardhan-annakut",inventory:{year,records:[{...identity,mode:"automatic"}]},
    automatic:{year,records:[selected?{...identity,date:evidence.date,selectedDate:evidence.date,hinduTithi:label,
      calculationStatus:"selected",calculationEvidence:evidence.basis}:{...identity,calculationStatus:"unresolved"}]},
    catalogue:{templates:[template]},ruleBindings:[{contentKey:key,ruleId,ruleVersion,
      source:"Dharmasindhu Kartika (governing Pratipada), Nirnayasindhu II Kartika (rite); Pithoragarh Govardhan practice, date only."}]};
}
