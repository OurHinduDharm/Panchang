import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {isPartialFestivalYear} from "../festival-partial-year.mjs";
export function buildPartialRelease(result,year,locationScope="Pithoragarh, India"){
  const c=result?.calculation,cover=result?.coverage;
  if(!c||c.year!==year||!cover||cover.issues?.length!==0||cover.expected!==c.inventory.records.length||
     c.inventory.records.length!==c.automatic.records.length||!Array.isArray(result.catalogueOutsideBindings))
    throw new Error("Independent inventory incomplete: "+year);
  const selected=c.automatic.records.filter(r=>r.calculationStatus==="selected");
  const ids=new Set(selected.map(r=>r.occurrenceId));
  const held=new Set(c.automatic.records.filter(r=>r.calculationStatus!=="selected").map(r=>r.occurrenceId));
  if(ids.size!==selected.length||ids.size+held.size!==c.inventory.records.length||
     result.issues.some(i=>!i.occurrenceId||!held.has(i.occurrenceId))||
     [...held].some(id=>!result.issues.some(i=>i.occurrenceId===id)))
    throw new Error("Unaccounted release decision: "+year);
  const assembled=assembleCalculatedFestivalYear({...c,
    inventory:{year,records:c.inventory.records.filter(r=>ids.has(r.occurrenceId))},
    automatic:{year,records:selected},exceptions:{year,schemaVersion:1,records:[]}});
  if(!assembled.annual||assembled.report.issues.length||assembled.annual.events.length!==selected.length)
    throw new Error("Selected scope assembly failed: "+year);
  const data={schemaVersion:1,year,status:"partial",completeYear:false,locationScope,
    registeredCount:c.inventory.records.length,heldCount:held.size,unboundKeyCount:result.catalogueOutsideBindings.length,
    eventCount:assembled.annual.events.length,events:assembled.annual.events};
  if(!isPartialFestivalYear(data,year,locationScope))throw new Error("Invalid partial annual payload: "+year);
  return data;
}
