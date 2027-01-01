import {isCalculatedFestivalYear} from "../festival-partial-year.mjs";
// A local month and its complete surrounding Panchang days. Keep this
// separate from the full-year input: it can only feed recurring rules.
export const FIRST_MONTH_HALO_DAYS=6;
const dayMs=86400000;
export function firstMonthWindow(year,month,days){
  if(!isCalculatedFestivalYear(year)||!Number.isInteger(month)||month<1||month>12)
    throw new Error("Invalid early festival month");
  const start=Date.UTC(year,month-1,1),end=Date.UTC(year,month,1);
  const offset=(start-Date.UTC(year,0,1))/dayMs-FIRST_MONTH_HALO_DAYS;
  const count=(end-start)/dayMs+2*FIRST_MONTH_HALO_DAYS;
  if(days!==undefined && (!Array.isArray(days)||days.length!==count||days.some((d,i)=>
    d?.date!==new Date(start+(i-FIRST_MONTH_HALO_DAYS)*dayMs).toISOString().slice(0,10)||
    !Array.isArray(d.tithiIntervals)||!d.tithiIntervals.length||
    !(Date.parse(d.sunrise)<Date.parse(d.sunset))||
    (i+1<count&&!(Date.parse(d.sunset)<Date.parse(days[i+1]?.sunrise))))))
    throw new Error("Incomplete local festival month evidence");
  const prefix=year+"-"+String(month).padStart(2,"0")+"-";
  return {offset,count,includes:date=>typeof date==="string"&&date.startsWith(prefix)};
}
