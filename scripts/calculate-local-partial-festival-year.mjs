import {isCalculatedFestivalYear} from "../festival-partial-year.mjs";
import {generateYear,generateAnnualPanchangBoundary} from "./generate-annual-dwadashi-review.mjs";
import {calculateDirectAnnualScope} from "./calculate-direct-annual-scope.mjs";
import {annualFestivalPanchangSampler} from "./annual-festival-panchang-sample.mjs";
import {buildPartialRelease} from "./build-partial-festival-release.mjs";
import {DIRECT_FESTIVAL_BOUNDARY_DAYS} from "./annual-adjacent-monthly-cycles.mjs";

// The same rule engine, coverage audit and release gate as the offline cache.
// No historical city-specific dates enter this calculation.
export async function calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy,onProgress=()=>{},samplePanchang,yieldToWorker}){
  if(!isCalculatedFestivalYear(year)||
     !location||typeof location.name!=="string"||!location.name.trim()||
     ![location.latitude,location.longitude,location.elevation].every(Number.isFinite)||
     Math.abs(location.latitude)>63||Math.abs(location.longitude)>180||
     location.elevation< -500||location.elevation>10000||location.timezone!=="Asia/Kolkata"||
     !rules||!Array.isArray(catalogue?.templates)||!astronomy)
    throw new Error("Invalid local annual festival input");
  // Keep the full target year; adjoining years contribute only the real
  // dates used to verify cycle ownership at the December/January boundaries.
  samplePanchang??=annualFestivalPanchangSampler(astronomy);
  if(yieldToWorker)await yieldToWorker();
  onProgress(year-1);
  const previous=generateAnnualPanchangBoundary(year-1,location,"end",DIRECT_FESTIVAL_BOUNDARY_DAYS,samplePanchang);
  if(yieldToWorker)await yieldToWorker();
  onProgress(year);
  const {annualReview:annual}=await generateYear(year,{location,rules,includeLegacyCatalogue:false,
    includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang,yieldToWorker});
  if(yieldToWorker)await yieldToWorker();
  onProgress(year+1);
  const next=generateAnnualPanchangBoundary(year+1,location,"start",DIRECT_FESTIVAL_BOUNDARY_DAYS+1,samplePanchang);
  if(yieldToWorker)await yieldToWorker();
  const result=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
  return buildPartialRelease(result,year,location.name);
}
