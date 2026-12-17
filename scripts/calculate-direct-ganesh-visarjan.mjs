// Final-day immersion, not the independent Anant Vrat or other household days.
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const key="श्रीगणेश विसर्जन", ruleId="ganesh-visarjan-final-anant-companion", ruleVersion="1";
const anant="अनंत चतुर्दशी", anantRule="anant-bhadrapada-chaturdashi-udaya";
const label="भाद्रपद शुक्ल चतुर्दशी";

export function calculateGaneshVisarjanCompanion(anantBatch,catalogue){
  const {year}=anantBatch;
  const rows=catalogue.templates.filter(t=>t.key===key),[template]=rows;
  if(rows.length!==1||template.title!==key||template.category!=="पर्व"||
     !template.description?.trim()||template.muhurtaRule||!inPublicFestivalScope(template))
    throw Error("Invalid final-day Ganesh Visarjan template");
  const identity={occurrenceId:[year,ruleId,key].join(":"),contentKey:key,ruleId,ruleVersion};
  const matches=anantBatch.automatic.records.filter(r=>r.contentKey===anant),[parent]=matches;
  const date=parent?.date, time=typeof date==="string"?Date.parse(date):NaN;
  const selected=matches.length===1&&parent.ruleId===anantRule&&parent.ruleVersion==="1"&&
    parent.occurrenceId===[year,anantRule,anant].join(":")&&parent.calculationStatus==="selected"&&
    (parent.calculationEvidence==="dharmasindhu-regular-unique-six-ghatika-sunrise"||
     (year>=2041&&parent.calculationEvidence==="dharmasindhu-regular-skipped-sunrise-madhyahna"))&&
    parent.hinduTithi===label&&date===parent.selectedDate&&Number.isFinite(time)&&
    date===new Date(time).toISOString().slice(0,10)&&date.startsWith(year+"-");
  return {year,scope:"ganesh-visarjan-final-day",inventory:{year,records:[{...identity,mode:"automatic"}]},
    automatic:{year,records:[selected?{...identity,date,selectedDate:date,hinduTithi:label,
      calculationStatus:"selected",calculationEvidence:parent.occurrenceId}:{...identity,calculationStatus:"unresolved"}]},
    catalogue:{templates:[template]},ruleBindings:[{contentKey:key,ruleId,ruleVersion,
      source:"Maharashtra Tourism, Ganesh Chaturthi: final public immersion day on Anant Chaturdashi. Date only."}]};
}
