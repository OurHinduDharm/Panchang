// A deliberately incomplete public calendar, never a full-year approval.
import {inPublicFestivalScope} from "./festival-public-scope.mjs";
import {validPanchangDate} from "./panchang-event-links.mjs";
export const FIRST_CALCULATED_FESTIVAL_YEAR=2031;
export const LAST_CALCULATED_FESTIVAL_YEAR=2050;
export const isCalculatedFestivalYear=year=>Number.isInteger(year)&&
  year>=FIRST_CALCULATED_FESTIVAL_YEAR&&year<=LAST_CALCULATED_FESTIVAL_YEAR;
const names=["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
export function isPartialFestivalYear(data,year,expectedLocation="Pithoragarh, India"){
  if(!isCalculatedFestivalYear(year)||data?.schemaVersion!==1||data.year!==year||
    data.status!=="partial"||data.completeYear!==false||typeof expectedLocation!=="string"||!expectedLocation.trim()||data.locationScope!==expectedLocation||
    !Number.isInteger(data.eventCount)||!Array.isArray(data.events)||data.events.length!==data.eventCount||
    !Number.isInteger(data.registeredCount)||!Number.isInteger(data.heldCount)||data.heldCount<0||
    data.registeredCount<data.eventCount+data.heldCount||!Number.isInteger(data.unboundKeyCount)||data.unboundKeyCount<0)return false;
  const seen=new Set(),months=new Set();
  for(const e of data.events){
    if(e?.reviewStatus!=="approved"||!validPanchangDate(e.date)||!e.date.startsWith(year+"-")||
       typeof e.title!=="string"||!e.title.trim()||typeof e.description!=="string"||!e.description.trim()||
       !inPublicFestivalScope(e))return false;
    const key=e.date+"::"+e.title;
    if(seen.has(key))return false;
    seen.add(key);months.add(e.date.slice(5,7));
  }
  return months.size===12;
}
export function partialFestivalMonth(data,year,month,expectedLocation="Pithoragarh, India"){
  if(!Number.isInteger(month)||month<1||month>12||!isPartialFestivalYear(data,year,expectedLocation))return null;
  const prefix=year+"-"+String(month).padStart(2,"0")+"-";
  return {schemaVersion:1,year,month,monthName:names[month-1],status:"partial",completeYear:false,
    locationScope:data.locationScope,events:data.events.filter(e=>e.date.startsWith(prefix)).map(e=>structuredClone(e))};
}

// Separate protocol for the verified recurring cards, not an annual-cache
// payload. The receiver validates the requested observer and exact month.
export function isFirstFestivalMonth(data,year,month,location){
  if(!isCalculatedFestivalYear(year)||!Number.isInteger(month)||month<1||month>12||
     data?.schemaVersion!==1||data.year!==year||data.month!==month||data.status!=="partial"||
     data.completeYear!==false||data.progress!=="month-first"||typeof location!=="string"||!location.trim()||
     data.locationScope!==location||!Array.isArray(data.events)||!data.events.length)return false;
  const prefix=year+"-"+String(month).padStart(2,"0")+"-",seen=new Set();
  return data.events.every(e=>{
    if(e?.reviewStatus!=="approved"||!validPanchangDate(e.date)||!e.date.startsWith(prefix)||
       typeof e.title!=="string"||!e.title.trim()||typeof e.description!=="string"||!e.description.trim()||
       !inPublicFestivalScope(e))return false;
    const id=e.date+"::"+e.title;
    if(seen.has(id))return false;
    seen.add(id);return true;
  });
}
