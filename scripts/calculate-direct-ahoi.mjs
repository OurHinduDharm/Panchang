// Pithoragarh scope: only years with a verified, unique local Pradosha.
// Dual evenings remain outside this rule.
import {reviewAnnualAutumnNights} from "./annual-autumn-night-evidence.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

export function inUniqueAhoiScope(annual) {
  const p = annual.location;
  return annual.year >= 2031 && annual.year <= 2040 && annual.year !== 2032 && annual.year !== 2040 && p?.latitude === 29.5828 &&
    p?.longitude === 80.2182 && p?.elevation === 1650;
}

export function calculateDirectAhoi({annual,catalogue}) {
  if (!inUniqueAhoiScope(annual)) return null;
  const year=annual.year,contentKey="अहोई अष्टमी",ruleId="ahoi-kartika-sole-pradosha",ruleVersion="1";
  const rows=catalogue.templates.filter(t=>t.key===contentKey);
  const [template]=rows;
  if(rows.length!==1||template.title!==contentKey||!inPublicFestivalScope(template))
    throw Error("Invalid Ahoi Ashtami template");
  const cycles=reviewAnnualAutumnNights(annual).filter(c=>c.name==="bahulashtami"&&c.monthKind!=="adhika");
  const [cycle]=cycles;
  const evening=cycle?.geometry?.pradosh;
  const date=cycles.length===1&&cycle.monthKind==="regular"&&evening?.length===1&&
    Date.parse(evening[0].end)-Date.parse(evening[0].start)>60000&&
    evening[0].date.startsWith(year+"-") ? evening[0].date : null;
  const identity={occurrenceId:[year,ruleId,contentKey].join(":"),contentKey,ruleId,ruleVersion};
  return {year,scope:"ahoi-ashtami",inventory:{year,records:[{...identity,mode:"automatic"}]},
    automatic:{year,records:[date?{...identity,date,selectedDate:date,calculationStatus:"selected",
      calculationEvidence:"witnessed-unique-local-kartika-ashtami-pradosha",hinduTithi:"कार्तिक कृष्ण अष्टमी"}:
      {...identity,calculationStatus:"unresolved"}]},
    catalogue:{templates:[{...template,
      description:"संतान की कुशलता की कामना से अहोई माता का व्रत किया जाता है। संध्या में माता का पूजन, कथा और तारों को अर्घ्य देने की परंपरा है।",
      muhurtaRule:""}]},
    ruleBindings:[{contentKey,ruleId,ruleVersion,
      source:"Drik Panchang Ahoi evening Puja; only one local Pradosha overlap, Pithoragarh unique-evening scope."}]};
}
