// Owner-authorized staged publication: only independently audited selected
// occurrences. Unresolved and unmapped cards never receive invented dates.
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {join} from "node:path";
import {generateYear} from "./generate-annual-dwadashi-review.mjs";
import {calculateDirectAnnualScope} from "./calculate-direct-annual-scope.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {collectLocalEclipseEvidence,attachLocalEclipseEvidence} from "./annual-local-eclipse-evidence.mjs";
import {isPartialFestivalYear} from "../festival-partial-year.mjs";
export function buildPartialRelease(result,year){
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
  if(!assembled.annual||assembled.report.issues.length)throw new Error("Selected scope assembly failed: "+year);
  const data={schemaVersion:1,year,status:"partial",completeYear:false,locationScope:"Pithoragarh, India",
    registeredCount:c.inventory.records.length,heldCount:held.size,unboundKeyCount:result.catalogueOutsideBindings.length,
    eventCount:assembled.annual.events.length,events:assembled.annual.events};
  if(!isPartialFestivalYear(data,year))throw new Error("Invalid partial annual payload: "+year);
  return data;
}
async function main(){
  const start=Number(process.argv[2]),end=Number(process.argv[3]);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<2031||end>2040||start>end)throw new Error("Invalid year range");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const catalogue=JSON.parse(await readFile(new URL("../data/festival-content-master.json",import.meta.url),"utf8"));
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const years=new Map(),out="artifacts/partial-festival-release";
  await mkdir(out,{recursive:true});
  for(let y=start-1;y<=end+1;y++){
    const a=y<=2031?JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+y+".json",import.meta.url),"utf8")):
      (await generateYear(y,{location,includeLegacyCatalogue:false})).annualReview;
    if(y>=start&&y<=end){
      // No inferred absence of eclipses. If the calculation is unavailable,
      // the existing Samaveda rule holds its occurrence.
      try{a.dailyPanchang=attachLocalEclipseEvidence(a.dailyPanchang,await collectLocalEclipseEvidence(y,a.location),y);}
      catch(error){console.warn("Local eclipse evidence unavailable for "+y+": "+error.message);}
    }
    years.set(y,a);
    if(y<start+1)continue;
    const year=y-1;
    const result=calculateDirectAnnualScope({annual:years.get(year),previous:years.get(year-1),next:a,catalogue,astronomy});
    const data=buildPartialRelease(result,year);
    const json=JSON.stringify(data);
    await writeFile(join(out,"partial-"+year+".json"),json+"\n");
    // Transport exact UTF-8 JSON in small log records for a reviewed data-only commit.
    const {events,...metadata}=data;
    console.log("PARTIAL_RELEASE_META="+JSON.stringify(metadata));
    for(const event of events)console.log("PARTIAL_RELEASE_EVENT="+JSON.stringify({year,event}));
    console.log("PARTIAL_RELEASE_END="+year);
    years.delete(year-1);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
