import {sampleFestivalPanchangDays} from "./generate-annual-dwadashi-review.mjs";
import {firstMonthWindow} from "./first-festival-month-window.mjs";
import {calculateDirectMonthlyVrataBatch} from "./calculate-direct-monthly-vrata-batch.mjs";
import {calculateDirectPradoshaShivaratriBatch} from "./calculate-direct-pradosha-shivaratri.mjs";
import {calculateDirectNamedVrataBatch} from "./calculate-direct-named-vrata-batch.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {chaitraMahagauri,hasChaitraMahagauriDaylightScope} from "./permanent-seasonal-festival-rules.mjs";
import {reviewAnnualNavratri} from "./annual-navratri-evidence.mjs";
import {isFirstFestivalMonth} from "../festival-partial-year.mjs";

// Only recurring rules with short, independently checked physical cycles
// appear early. Year-owned festivals and the full release gate stay on the
// normal annual path, with no provisional dates or changed religious rules.
export function calculateFirstFestivalMonth({year,month,location,catalogue,samplePanchang}){
  const {offset,count,includes}=firstMonthWindow(year,month);
  const dailyPanchang=sampleFestivalPanchangDays(year,location,offset,count,samplePanchang);
  const input={annual:{year,dailyPanchang},month,catalogue};
  const batches=[
    calculateDirectMonthlyVrataBatch({...input,includeDarsha:true,includeAshtami:true,includeMahaAshtami:true}),
    calculateDirectPradoshaShivaratriBatch({...input,includeMahashivaratri:true}),
    calculateDirectNamedVrataBatch(input)
  ];
  for(const batch of batches){
    const held=new Set(batch.automatic.records.filter(r=>r.calculationStatus!=="selected").map(r=>r.occurrenceId));
    // Do not display a batch with missing or unidentified evidence (or
    // a structural error) just because some other cycles selected a date.
    if(batch.issues.some(i=>!held.has(i.occurrenceId))||
       batch.inventory.records.length!==batch.automatic.records.length)
      throw new Error("Incomplete early month coverage");
  }
  const selected=batches.flatMap(b=>b.automatic.records).filter(r=>r.calculationStatus==="selected"&&includes(r.date));
  // The named Mahagauri card arrives with the annual calculation. Do not
  // flash its generic replacement while only the local month is available.
  const generic=selected.find(r=>r.contentKey==="मासिक दुर्गाष्टमी"&&r.hinduTithi===chaitraMahagauri.hinduTithi);
  const date=generic&&hasChaitraMahagauriDaylightScope(year,location)
    ?chaitraMahagauri.calculate({year,dailyPanchang,provenance:{location},navratri:reviewAnnualNavratri(dailyPanchang,{location})}).date
    :undefined;
  const automatic=generic&&date===generic.date?selected.filter(r=>r!==generic):selected;
  const ids=new Set(automatic.map(r=>r.occurrenceId));
  if(ids.size!==automatic.length)throw new Error("Duplicate early month occurrence");
  const {annual}=assembleCalculatedFestivalYear({year,
    inventory:{year,records:batches.flatMap(b=>b.inventory.records).filter(r=>ids.has(r.occurrenceId))},
    automatic:{year,records:automatic},exceptions:{year,schemaVersion:1,records:[]},
    ruleBindings:batches.flatMap(b=>b.ruleBindings),catalogue:{templates:batches.flatMap(b=>b.catalogue.templates)}
  });
  const data={schemaVersion:1,year,month,status:"partial",completeYear:false,progress:"month-first",
    locationScope:location.name,events:annual?.events};
  if(!isFirstFestivalMonth(data,year,month,location.name))throw new Error("Invalid early month");
  return data;
}
