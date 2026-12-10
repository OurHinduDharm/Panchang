// Adjacent-year context for independent monthly rites. Review only.
// A physical tithi cycle may touch two civil years; an observance belongs
// only to the year of its independently selected local date.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,nextIndex} from "../festival-tithi-partitions.mjs";
import {reviewAnnualMonthlyDurgashtami} from "./annual-monthly-durgashtami-evidence.mjs";
import {reviewAnnualMonthlySkanda} from "./annual-monthly-skanda-evidence.mjs";
import {reviewAnnualPurnima} from "./annual-purnima-evidence.mjs";
import {reviewAnnualDarsha} from "./annual-shraddha-evidence.mjs";
// The Manvadi inventory checks 40 days each side of Jan 1, inclusive.
// This is also the maximum preceding window used by the independent audit.
export const DIRECT_FESTIVAL_BOUNDARY_DAYS=40;
const ms=Date.parse,dayMs=86400000,padding=4;
const dateAt=(year,offset)=>new Date(Date.UTC(year,0,1)+offset*dayMs).toISOString().slice(0,10);
const lengthOf=year=>(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/dayMs;
function compatible(a,b){
 const keys=["latitude","longitude","elevation","timezone","timezoneOffset"];
 return !!a?.library&&a.library===b?.library&&a.schemaVersion!=null&&a.schemaVersion===b.schemaVersion&&
  keys.every(k=>a.location?.[k]!=null&&a.location[k]===b.location?.[k]);
}
function validEdge(annual,year,side){
 if(annual?.year!==year||!Array.isArray(annual.dailyPanchang))return false;
 if(annual.boundarySide!==undefined){
  if(annual.boundarySide!==side)return false;
  const count=DIRECT_FESTIVAL_BOUNDARY_DAYS+(side==="start"?1:0);
  const offset=side==="start"?0:lengthOf(year)-count;
  return annual.dailyPanchang.length===count&&annual.dailyPanchang.every((d,i)=>
   d?.date===dateAt(year,offset+i)&&Array.isArray(d.tithiIntervals)&&d.tithiIntervals.length>0);
 }
 if(annual.dailyPanchang.length!==lengthOf(year))return false;
 const offset=side==="start"?0:lengthOf(year)-padding;
 const slice=annual.dailyPanchang.slice(offset,offset+padding);
 return slice.every((d,i)=>d.date===dateAt(year,offset+i)&&Array.isArray(d.tithiIntervals)&&d.tithiIntervals.length>0);
}
function selection(field,date,year,cycleId){
 const ownerYear=typeof date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Number(date.slice(0,4)):null;
 return {field,cycleId,calculatedDate:ownerYear!==null?date:null,ownerYear,
  selectedDate:ownerYear===year?date:null,
  status:ownerYear===null?"manual-review":ownerYear===year?"date-selected-needs-source-approval":"belongs-to-adjacent-year",publishable:false};
}
const rules=[
 ["monthly-durgashtami",reviewAnnualMonthlyDurgashtami,["selectedDate"]],
 ["monthly-skanda-shashthi",reviewAnnualMonthlySkanda,["selectedDate"]],
 ["purnima",reviewAnnualPurnima,["generalDate","fastingDate"]],
 ["darsha-amavasya",reviewAnnualDarsha,["selectedDate"]]
];
function seam(annual,neighbor,side){
 const year=annual.year,previous=side==="previous",neighborYear=year+(previous?-1:1);
 const targetSide=previous?"start":"end",otherSide=previous?"end":"start";
 const targetDate=previous?dateAt(year,0):dateAt(year,lengthOf(year)-1);
 const hold=reason=>({side,neighborYear,targetDate,status:"manual-review",reason,cycles:[],publishable:false});
 if(!neighbor)return hold("adjacent-year-data-unavailable");
 if(!compatible(annual,neighbor))return hold("incompatible-observer-or-calculation-provenance");
 if(annual.boundarySide!==undefined||!validEdge(annual,year,targetSide)||!validEdge(neighbor,neighborYear,otherSide))return hold("invalid-adjacent-year-edge");
 const left=previous?neighbor.dailyPanchang.slice(-padding):annual.dailyPanchang.slice(-padding);
 const right=previous?annual.dailyPanchang.slice(0,padding):neighbor.dailyPanchang.slice(0,padding);
 const raw=[...left,...right];
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
 if(days.length!==padding*2||days.some((d,i)=>i>0&&ms(d.date)-ms(days[i-1].date)!==dayMs))return hold("nonconsecutive-year-edge");
 // Validate every supplied complete local partition and index transition.
 // Never repair a gap or jump across the civil-year join.
 for(let i=0;i<days.length-1;i++){
  const d=days[i],n=days[i+1];
  if(!completeDay(d,n))return hold("incomplete-or-inconsistent-year-edge-partition");
  const last=d.tithis.at(-1).index,first=n.tithis[0]?.index;
  if(last!==first&&nextIndex(last)!==first)return hold("inconsistent-year-edge-tithi-transition");
 }
 const padded={...annual,dailyPanchang:raw};
 const cycles=rules.flatMap(([ruleId,review,fields])=>review(padded)
  .filter(c=>c.windows.some(w=>w.date===targetDate)||c.firstEvidenceDate===targetDate)
  .map(c=>({ruleId,cycleId:c.cycleId,month:c.month,monthKind:c.monthKind,
   cycleStart:c.cycleStart,cycleEnd:c.cycleEnd,windows:c.windows,reason:c.reason??null,
   evidence:c,
   selections:fields.map(field=>selection(field,c[field],year,c.cycleId)),
   traditionAlternatives:(c.traditionAlternatives??[]).map(a=>({...a,ownership:selection(a.tradition,a.date,year,c.cycleId)})),
   publishable:false})));
 return {side,neighborYear,targetDate,status:"context-validated-review-only",reason:null,
  contextDates:raw.map(d=>d.date),cycles,publishable:false};
}
export function reviewAdjacentMonthlyCycles(annual,{previous=null,next=null}={}){
 if(!Number.isInteger(annual?.year)||annual.year<1900||annual.year>2200)throw Error("Invalid target year");
 return {year:annual.year,status:"review-only-not-approved",publishable:false,
  boundaries:[seam(annual,previous,"previous"),seam(annual,next,"next")]};
}


// Replace only an incomplete annual cycle whose exact evidence date is
// present in a uniquely matched, validated complete boundary interval.
// Keep the full physical interval even when its observance belongs elsewhere.
export function integrateAdjacentMonthlyCycles(rows,report,ruleId){
 const candidates=(report?.boundaries??[]).filter(b=>b.status==="context-validated-review-only")
  .flatMap(b=>b.cycles.filter(c=>c.ruleId===ruleId&&c.cycleId&&c.evidence?.cycleId===c.cycleId)
   .map(c=>({cycle:c,side:b.side,neighborYear:b.neighborYear})));
 return rows.map(row=>{
  if(row.cycleId||row.windows?.length||!row.monthKind)return row;
  const matches=candidates.filter(({cycle:c})=>c.month===row.month&&c.monthKind===row.monthKind&&
   c.windows.some(w=>w.date===row.firstEvidenceDate));
  if(matches.length!==1)return row;
  const {cycle:c,side,neighborYear}=matches[0];
  const ownedFields=Object.fromEntries(c.selections.map(x=>[x.field,x.selectedDate]));
  const allOutside=c.selections.length>0&&c.selections.every(x=>x.status==="belongs-to-adjacent-year");
  return {...c.evidence,...ownedFields,firstEvidenceDate:row.firstEvidenceDate,
   ...(allOutside?{status:"belongs-to-adjacent-year"}:{}),
   adjacentYearContext:{side,neighborYear,cycleId:c.cycleId,selections:c.selections,
    traditionAlternatives:c.traditionAlternatives},publishable:false};
 });
}

// A date is exempt from the ordinary boundary hold only when the exact
// component's complete physical cycle proves ownership of that field.
export function hasVerifiedAdjacentSelection(component,date,year){
 if(!date||!date.startsWith(year+"-")||!component?.selectedCycleId)return false;
 const fields={
  "monthly-durgashtami-shukla-para-review":"selectedDate",
  "monthly-skanda-panchami-shashthi-review":"selectedDate",
  "darsha-amavasya-aparahna-review":"selectedDate",
  "purnima-general-udaya-review":"generalDate",
  "purnima-vrat-madhyahna-review":"fastingDate"
 };
 const field=fields[component.ruleId];
 if(!field||component.selectedDate!==date)return false;
 const matches=(component.occurrences??[]).filter(c=>c.cycleId===component.selectedCycleId&&
  c.adjacentYearContext?.cycleId===c.cycleId&&c[field]===date&&
  c.adjacentYearContext.selections?.some(s=>s.field===field&&s.cycleId===c.cycleId&&s.selectedDate===date&&s.ownerYear===year&&s.status==="date-selected-needs-source-approval"));
 return matches.length===1;
}
