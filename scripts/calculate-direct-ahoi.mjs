// Future unique local Pradosha; legacy dual-evening exceptions remain Pithoragarh-only. No clock times.
import {reviewAnnualAutumnNights} from "./annual-autumn-night-evidence.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

export function inUniqueAhoiScope(annual) {
  const p = annual.location;
  return (annual.year >= 2041 && annual.year <= 2050) || annual.year >= 2031 && annual.year <= 2040 && p?.latitude === 29.5828 &&
    p?.longitude === 80.2182 && p?.elevation === 1650;
}

export function calculateDirectAhoi({annual,catalogue}) {
  if (!inUniqueAhoiScope(annual)) return null;
  const year=annual.year,contentKey="अहोई अष्टमी",ruleVersion="1";
  const lateFirst=year===2032,dual=lateFirst||year===2040;
  const ruleId=lateFirst?"ahoi-kartika-witnessed-late-first-pradosha":
    dual?"ahoi-kartika-first-full-pradosha":"ahoi-kartika-sole-pradosha";
  const rows=catalogue.templates.filter(t=>t.key===contentKey);
  const [template]=rows;
  if(rows.length!==1||template.title!==contentKey||!inPublicFestivalScope(template))
    throw Error("Invalid Ahoi Ashtami template");
  const cycles=reviewAnnualAutumnNights(annual).filter(c=>c.name==="bahulashtami"&&c.monthKind!=="adhika");
  const [cycle]=cycles;
  const evening=cycle?.geometry?.pradosh;
  const date=cycles.length===1&&cycle.monthKind==="regular"&&(dual?evening?.length===2&&cycle.geometry.fullPradosh.length===1&&
      cycle.geometry.fullPradosh[0].date===evening[lateFirst?1:0].date&&
      (!lateFirst||!cycle.geometry.earlyPradosh.some(w=>w.date===evening[0].date))&&
      Date.parse(evening[1].date)-Date.parse(evening[0].date)===86400000&&
      Date.parse(evening[1].end)-Date.parse(evening[1].start)>60000:evening?.length===1)&&
    Date.parse(evening[0].end)-Date.parse(evening[0].start)>60000&&
    evening[0].date.startsWith(year+"-") ? evening[0].date : null;
  const identity={occurrenceId:[year,ruleId,contentKey].join(":"),contentKey,ruleId,ruleVersion};
  return {year,scope:"ahoi-ashtami",inventory:{year,records:[{...identity,mode:"automatic"}]},
    automatic:{year,records:[date?{...identity,date,selectedDate:date,calculationStatus:"selected",
      calculationEvidence:lateFirst?"witnessed-late-first-pradosha-date-only":dual?"witnessed-first-full-second-partial-pradosha":"witnessed-unique-local-kartika-ashtami-pradosha",hinduTithi:"कार्तिक कृष्ण अष्टमी"}:
      {...identity,calculationStatus:"unresolved"}]},
    catalogue:{templates:[{...template,
      description:"संतान की कुशलता की कामना से अहोई माता का व्रत किया जाता है। संध्या में माता का पूजन, कथा और तारों को अर्घ्य देने की परंपरा है।",
      muhurtaRule:""}]},
    ruleBindings:[{contentKey,ruleId,ruleVersion,
      source:lateFirst?"Ahoi calendar date confirmed for the local late-first, full-second evening case; no derived puja interval.":dual?"Ahoi evening puja: the reviewed Pithoragarh case with a full first Pradosha and a partial second.":
        "Ahoi evening puja: require one qualifying local Pradosha overlap; leave conflicting evening cases unresolved."}]};
}
